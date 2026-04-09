from fastapi import APIRouter, HTTPException, UploadFile, File, Form
import shutil
import uuid
import os
from pathlib import Path
from pydantic import BaseModel
from typing import List, Optional
from app.models.course import Course, Topic, Material
from app.models.enrollment import Enrollment
from app.models.user import User, UserRole
from beanie import PydanticObjectId

router = APIRouter()
BACKEND_DIR = Path(__file__).resolve().parents[2]
UPLOAD_DIR = BACKEND_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
PUBLIC_API_BASE_URL = os.getenv("PUBLIC_API_BASE_URL", "http://127.0.0.1:8000")

class CourseCreate(BaseModel):
    title: str
    description: str
    teacher_id: PydanticObjectId

class TopicCreate(BaseModel):
    title: str
    description: Optional[str] = None
    parent_topic_id: Optional[PydanticObjectId] = None


class JoinCourseRequest(BaseModel):
    student_id: PydanticObjectId


async def _get_student(student_id: PydanticObjectId) -> User:
    student = await User.get(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    if student.role != UserRole.STUDENT:
        raise HTTPException(status_code=400, detail="Only student accounts can join courses")
    return student

async def _get_teacher(teacher_id: PydanticObjectId) -> User:
    teacher = await User.get(teacher_id)
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
    if teacher.role not in [UserRole.TEACHER, UserRole.ADMIN]:
        raise HTTPException(status_code=400, detail="Only teacher/admin accounts can create courses")
    return teacher

@router.post("")
async def create_course(course_data: CourseCreate):
    teacher = await _get_teacher(course_data.teacher_id)
    
    course = Course(
        title=course_data.title,
        description=course_data.description,
        teacher=teacher
    )
    await course.insert()
    return course

@router.get("")
async def list_courses():
    courses = await Course.find_all().to_list()
    return courses

# NOTE: This MUST be registered before /{course_id} to avoid route shadowing
@router.get("/student/{student_id}")
async def get_student_courses(student_id: PydanticObjectId):
    # Support both string and ObjectId-shaped historic records.
    enrollments = await Enrollment.find(
        {
            "$or": [
                {"student_id": str(student_id)},
                {"student_id": student_id},
            ]
        }
    ).to_list()
    if not enrollments:
        return []

    course_ids = []
    for record in enrollments:
        try:
            course_ids.append(PydanticObjectId(record.course_id))
        except Exception:
            if isinstance(record.course_id, PydanticObjectId):
                course_ids.append(record.course_id)

    if not course_ids:
        return []

    courses = await Course.find({"_id": {"$in": course_ids}}).to_list()
    return courses

@router.get("/{course_id}")
async def get_course(course_id: PydanticObjectId):
    course = await Course.get(course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return course

@router.post("/{course_id}/topics")
async def add_topic(course_id: PydanticObjectId, topic_data: TopicCreate):
    course = await Course.get(course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    topic = Topic(
        title=topic_data.title,
        description=topic_data.description,
        parent_topic_id=str(topic_data.parent_topic_id) if topic_data.parent_topic_id else None,
        course_id=str(course_id)
    )
    await topic.insert()
    return topic

@router.post("/{course_id}/topics/{topic_id}/materials")
async def add_material(course_id: PydanticObjectId, topic_id: PydanticObjectId, material: Material):
    topic = await Topic.get(topic_id)
    if not topic or topic.course_id != str(course_id):
        raise HTTPException(status_code=404, detail="Topic not found or course mismatch")
    
    if not hasattr(topic, 'materials') or topic.materials is None:
        topic.materials = []
        
    topic.materials.append(material)
    await topic.save()
    return topic


@router.post("/{course_id}/topics/{topic_id}/upload-material")
async def upload_material(
    course_id: str,
    topic_id: PydanticObjectId,
    topic_title: str = Form(...),
    file: UploadFile = File(...)
):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")

    topic = await Topic.get(topic_id)
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")

    # Save file
    file_ext = os.path.splitext(file.filename)[1]
    unique_filename = f"{uuid.uuid4()}{file_ext}"
    upload_path = UPLOAD_DIR / unique_filename
    
    with open(upload_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Use configured base URL for serving uploaded files.
    file_url = f"{PUBLIC_API_BASE_URL}/uploads/{unique_filename}"
    
    material = Material(title=topic_title or file.filename, url=file_url, type="pdf")
    topic.materials.append(material)
    await topic.save()
    
    return topic

@router.get("/{course_id}/topics")
async def get_course_topics(course_id: PydanticObjectId):
    topics = await Topic.find(Topic.course_id == str(course_id)).to_list()
    return topics


@router.post("/join/{course_id}")
async def join_course(course_id: PydanticObjectId, payload: JoinCourseRequest):
    course = await Course.get(course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")

    student = await _get_student(payload.student_id)
    existing = await Enrollment.find_one(
        Enrollment.course_id == str(course_id),
        Enrollment.student_id == str(student.id),
    )
    if existing:
        return {
            "message": "Already enrolled",
            "course_id": str(course_id),
            "student_id": str(student.id),
        }

    enrollment = Enrollment(course_id=str(course_id), student_id=str(student.id))
    await enrollment.insert()
    return {
        "message": "Joined course successfully",
        "course_id": str(course_id),
        "student_id": str(student.id),
    }


# (Moved above /{course_id} to fix route matching order — kept here as reference)


@router.delete("/{course_id}")
async def delete_course(course_id: PydanticObjectId):
    course = await Course.get(course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")

    # Delete all topics belonging to this course
    await Topic.find(Topic.course_id == str(course_id)).delete()
    # Delete all enrollments for this course
    await Enrollment.find(Enrollment.course_id == str(course_id)).delete()
    await course.delete()
    return {"message": "Course deleted successfully"}


@router.delete("/{course_id}/topics/{topic_id}")
async def delete_topic(course_id: PydanticObjectId, topic_id: PydanticObjectId):
    topic = await Topic.get(topic_id)
    if not topic or topic.course_id != str(course_id):
        raise HTTPException(status_code=404, detail="Topic not found")
    await topic.delete()
    return {"message": "Topic deleted successfully"}
