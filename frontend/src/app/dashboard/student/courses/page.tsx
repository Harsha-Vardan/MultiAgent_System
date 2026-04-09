"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import TopNav from "@/components/layout/TopNav";
import { PlusCircle, Copy } from "lucide-react";
import { api } from "@/lib/api";
import { getAuthUser } from "@/lib/auth";

const STORAGE_KEY = "asc_student_id";

export default function StudentCourses() {
  const [courseIdInput, setCourseIdInput] = useState("");
  const [courses, setCourses] = useState<any[]>([]);
  const [status, setStatus] = useState("");
  const [studentId, setStudentId] = useState("");

  const fetchMyCourses = async (activeStudentId: string) => {
    if (!activeStudentId) {
      setCourses([]);
      return;
    }
    try {
      const res = await api.get(`/courses/student/${activeStudentId}`);
      setCourses(res.data);
    } catch (error) {
      console.error("Failed to fetch student courses", error);
    }
  };

  useEffect(() => {
    const authUser = getAuthUser();
    const savedStudentId = window.localStorage.getItem(STORAGE_KEY) || "";
    const resolvedStudentId =
      authUser?.role === "student" ? authUser.id : savedStudentId;

    setStudentId(resolvedStudentId || "");
    if (resolvedStudentId) {
      window.localStorage.setItem(STORAGE_KEY, resolvedStudentId);
    }
    fetchMyCourses(resolvedStudentId || "");
  }, []);

  const joinCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("");
    if (!studentId) {
      setStatus("Student session not found. Please log in as a student.");
      return;
    }
    try {
      const res = await api.post(`/courses/join/${courseIdInput.trim()}`, {
        student_id: studentId,
      });
      const nextStudentId = res.data?.student_id || studentId;
      if (nextStudentId) {
        window.localStorage.setItem(STORAGE_KEY, nextStudentId);
        setStudentId(nextStudentId);
        fetchMyCourses(nextStudentId);
      }
      setStatus("Joined successfully.");
      setCourseIdInput("");
    } catch (error: any) {
      const detail =
        error?.response?.data?.detail ||
        "Could not join course. Check courseId.";
      setStatus(detail);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto bg-gray-50">
      <TopNav title="My Courses" />
      <main className="flex-1 p-8">
        <h2 className="text-xl font-bold text-gray-800">Enrolled Courses</h2>
        <p className="mt-2 text-gray-600">
          Join a class instantly using only its courseId.
        </p>

        <form
          onSubmit={joinCourse}
          className="mt-6 bg-white border border-gray-200 rounded-xl p-4 flex flex-col gap-3 md:flex-row md:items-center"
        >
          <input
            value={courseIdInput}
            onChange={(e) => setCourseIdInput(e.target.value)}
            placeholder="Paste courseId (e.g. 67f...)"
            required
            className="flex-1 px-4 py-2 rounded-lg border border-gray-300 text-gray-900"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-700"
          >
            <PlusCircle className="w-4 h-4" />
            Join Course
          </button>
        </form>

        {status ? <p className="mt-3 text-sm text-gray-600">{status}</p> : null}
        {studentId ? (
          <p className="mt-1 text-xs text-gray-400">
            Student session: {studentId}
          </p>
        ) : null}

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {courses.length === 0 ? (
            <div className="col-span-full p-6 text-gray-500 border-2 border-dashed border-gray-200 rounded-xl">
              No enrolled courses yet. Join with a courseId above.
            </div>
          ) : (
            courses.map((course) => (
              <div
                key={course._id}
                className="bg-white rounded-xl border border-gray-200 p-5"
              >
                <h3 className="font-bold text-gray-900">{course.title}</h3>
                <div className="flex items-center gap-2 mt-2">
                  <code className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded font-mono break-all">
                    ID: {course._id}
                  </code>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(course._id);
                      alert("Course ID copied to clipboard!");
                    }}
                    className="text-gray-400 hover:text-blue-500 transition-colors"
                    title="Copy Course ID"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="mt-2 text-sm text-gray-600 line-clamp-3">
                  {course.description}
                </p>
                <Link
                  href={`/dashboard/student/courses/${course._id}`}
                  className="inline-block mt-4 text-sm font-semibold text-blue-600 hover:text-blue-700"
                >
                  Open Course
                </Link>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
