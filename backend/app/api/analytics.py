from fastapi import APIRouter, HTTPException
from app.models.user import User
from app.models.quiz import QuizResult, Quiz
from app.models.enrollment import Enrollment
from beanie import PydanticObjectId
from typing import Optional

router = APIRouter()


async def _compute_student_progress(user: User) -> dict:
    student_id = str(user.id)
    profile = user.knowledge_profile or {}
    activity = getattr(user, "topic_activity", {}) or {}

    quiz_results = await QuizResult.find(QuizResult.student_id == student_id).to_list()
    quizzes_by_id: dict[str, Quiz] = {}

    quiz_attempts: dict[str, int] = {}
    quiz_avg_accumulator: dict[str, list[float]] = {}

    for result in quiz_results:
        if result.quiz_id not in quizzes_by_id:
            try:
                q = await Quiz.get(PydanticObjectId(result.quiz_id))
                if q:
                    quizzes_by_id[result.quiz_id] = q
            except Exception:
                continue

        quiz = quizzes_by_id.get(result.quiz_id)
        if not quiz:
            continue

        for idx, question in enumerate(quiz.questions):
            selected = result.answers[idx] if idx < len(result.answers) else -1
            correct = selected == question.correct_option_index
            raw_topics = question.topic_ids if question.topic_ids else [quiz.title]
            for raw_topic in raw_topics:
                topic = (raw_topic or "general").strip().lower()
                if not topic:
                    topic = "general"
                quiz_attempts[topic] = quiz_attempts.get(topic, 0) + 1
                scores = quiz_avg_accumulator.get(topic, [])
                scores.append(100.0 if correct else 0.0)
                quiz_avg_accumulator[topic] = scores

    topics = sorted(set(list(profile.keys()) + list(activity.keys()) + list(quiz_attempts.keys())))
    topic_progress = []
    for topic in topics:
        score = float(profile.get(topic, 50.0))
        events = activity.get(topic, [])
        recent = events[-5:] if events else []

        trend = "stable"
        if len(recent) >= 2:
            delta = float(recent[-1].get("resulting_score", score)) - float(recent[0].get("resulting_score", score))
            if delta > 3:
                trend = "up"
            elif delta < -3:
                trend = "down"

        quiz_scores = quiz_avg_accumulator.get(topic, [])
        quiz_avg = round(sum(quiz_scores) / len(quiz_scores), 1) if quiz_scores else None

        mastery = "strong" if score >= 75 else "developing" if score >= 50 else "weak"
        topic_progress.append(
            {
                "topic": topic,
                "mastery_score": round(score, 1),
                "mastery_level": mastery,
                "trend": trend,
                "activity_count": len(events),
                "quiz_attempts": quiz_attempts.get(topic, 0),
                "quiz_accuracy": quiz_avg,
                "last_activity": events[-1].get("timestamp") if events else None,
            }
        )

    topic_progress.sort(key=lambda x: x["mastery_score"])
    weak_topics = [item["topic"] for item in topic_progress if item["mastery_score"] < 60][:5]

    overall_mastery = (
        round(sum(item["mastery_score"] for item in topic_progress) / len(topic_progress), 1)
        if topic_progress
        else 0.0
    )

    return {
        "student_id": student_id,
        "name": user.name,
        "knowledge_profile": profile,
        "topic_progress": topic_progress,
        "overall_mastery": overall_mastery,
        "weak_topics": weak_topics,
        "insights": {
            "tracked_topics": len(topic_progress),
            "total_quiz_results": len(quiz_results),
        },
    }


@router.get("/student/{student_id}/progress")
async def get_student_progress(student_id: PydanticObjectId):
    user = await User.get(student_id)
    if not user:
        raise HTTPException(status_code=404, detail="Student not found")
    return await _compute_student_progress(user)


@router.get("/teacher/students-progress")
async def get_teacher_students_progress(course_id: Optional[str] = None):
    """
    Returns per-student progress summary for teacher dashboards.
    If course_id is provided, only includes students enrolled in that course.
    """
    try:
        students: list[User] = []
        if course_id:
            enrollments = await Enrollment.find(Enrollment.course_id == str(course_id)).to_list()
            student_ids = list({e.student_id for e in enrollments if e.student_id})
            if student_ids:
                object_ids = []
                for sid in student_ids:
                    try:
                        object_ids.append(PydanticObjectId(sid))
                    except Exception:
                        continue
                students = await User.find(
                    {
                        "$and": [
                            {"_id": {"$in": object_ids}},
                            {"role": "student"},
                        ]
                    }
                ).to_list()
            else:
                students = []
        else:
            students = await User.find(User.role == "student").to_list()

        rows = []
        for student in students:
            progress = await _compute_student_progress(student)
            rows.append(
                {
                    "student_id": progress["student_id"],
                    "name": progress["name"],
                    "overall_mastery": progress["overall_mastery"],
                    "tracked_topics": progress["insights"]["tracked_topics"],
                    "quiz_submissions": progress["insights"]["total_quiz_results"],
                    "weak_topics": progress["weak_topics"],
                }
            )

        rows.sort(key=lambda row: row["overall_mastery"])
        return {"students": rows, "count": len(rows), "course_id": course_id}
    except Exception as e:
        print(f"Error in get_teacher_students_progress: {e}")
        return {"students": [], "count": 0, "course_id": course_id, "error": str(e)}


@router.get("/teacher/weaknesses")
async def get_global_weaknesses():
    """
    Aggregates knowledge profiles across all students to find
    topics where average score < 60 (areas of weakness).
    """
    try:
        users = await User.find(User.role == "student").to_list()

        topic_aggregates: dict[str, float] = {}
        topic_counts: dict[str, int] = {}

        for u in users:
            # Safely handle missing or empty knowledge profiles
            profile = getattr(u, "knowledge_profile", {}) or {}
            for topic, score in profile.items():
                topic_aggregates[topic] = topic_aggregates.get(topic, 0) + score
                topic_counts[topic] = topic_counts.get(topic, 0) + 1

        result = []
        for topic, total_score in topic_aggregates.items():
            count = topic_counts[topic]
            if count > 0:
                avg = total_score / count
                result.append({
                    "topic": topic,
                    "average_score": round(avg, 1),
                    "student_count": count,
                })

        # Sort by average score ascending (weakest first)
        result.sort(key=lambda x: x["average_score"])
        return {"weaknesses": result}
    except Exception as e:
        print(f"Error in get_global_weaknesses: {e}")
        return {"weaknesses": [], "error": str(e)}


@router.get("/class/overview")
async def get_class_overview():
    """
    High-level stats for the teacher analytics dashboard.
    """
    try:
        all_students = await User.find(User.role == "student").to_list()
        student_count = len(all_students)

        # Average knowledge score across all student profiles
        all_scores = []
        for u in all_students:
            profile = getattr(u, "knowledge_profile", {}) or {}
            if profile:
                all_scores.extend(profile.values())
        
        avg_score = round(sum(all_scores) / len(all_scores), 1) if all_scores else 0

        # Quiz result stats
        all_results = await QuizResult.find_all().to_list()
        quiz_count = len(all_results)

        # Enrollment count
        all_enrollments = await Enrollment.find_all().to_list()

        return {
            "total_students": student_count,
            "average_knowledge_score": avg_score,
            "total_quiz_submissions": quiz_count,
            "total_enrollments": len(all_enrollments),
        }
    except Exception as e:
        print(f"Error in get_class_overview: {e}")
        return {
            "total_students": 0,
            "average_knowledge_score": 0,
            "total_quiz_submissions": 0,
            "total_enrollments": 0,
            "error": str(e)
        }
