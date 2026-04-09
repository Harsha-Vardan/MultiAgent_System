"use client";

import React, { useEffect, useMemo, useState } from "react";
import TopNav from "@/components/layout/TopNav";
import StudentChatbot from "@/components/AI/StudentChatbot";
import { api } from "@/lib/api";
import { getAuthUser } from "@/lib/auth";
import { motion } from "framer-motion";
import Link from "next/link";
import { BookOpen, Code, Trophy, Clock } from "lucide-react";

interface Course {
  _id: string;
  title: string;
  description: string;
}

interface QuizItem {
  _id: string;
  title: string;
}

interface Assignment {
  _id: string;
  type: string;
}

interface QuizResult {
  quiz_id: string;
}

interface Submission {
  assignment_id: string;
}

interface StudentProgress {
  overall_mastery?: number;
  weak_topics?: string[];
}

const colorClasses = [
  "bg-blue-600",
  "bg-indigo-600",
  "bg-emerald-500",
  "bg-amber-500",
];

export default function StudentDashboard() {
  const [studentId, setStudentId] = useState("");
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState<Course[]>([]);
  const [progress, setProgress] = useState<StudentProgress | null>(null);
  const [courseProgress, setCourseProgress] = useState<Record<string, number>>(
    {},
  );
  const [codingTasksCount, setCodingTasksCount] = useState(0);
  const [pendingQuizzesCount, setPendingQuizzesCount] = useState(0);
  const [nextQuizTitle, setNextQuizTitle] = useState("");

  useEffect(() => {
    const auth = getAuthUser();
    const sid = auth?.role === "student" ? auth.id : "";
    setStudentId(sid);

    const load = async () => {
      if (!sid) {
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const [coursesRes, progressRes, resultsRes, submissionsRes] =
          await Promise.all([
            api.get(`/courses/student/${sid}`).catch(() => ({ data: [] })),
            api
              .get(`/analytics/student/${sid}/progress`)
              .catch(() => ({ data: {} })),
            api
              .get(`/quizzes/student/${sid}/results`)
              .catch(() => ({ data: [] })),
            api.get(`/assignments/student/${sid}`).catch(() => ({ data: [] })),
          ]);

        const enrolledCourses: Course[] = coursesRes.data || [];
        const quizResults: QuizResult[] = resultsRes.data || [];
        const submissions: Submission[] = submissionsRes.data || [];

        setCourses(enrolledCourses);
        setProgress(progressRes.data || null);

        const completedQuizIds = new Set(
          (quizResults || []).map((r) => String(r.quiz_id)),
        );
        const submittedAssignmentIds = new Set(
          (submissions || []).map((s: any) =>
            String(s.assignment_id || s.assignment?._id || ""),
          ),
        );

        let totalCodingTasks = 0;
        let totalPendingQuizzes = 0;
        const perCourseProgress: Record<string, number> = {};
        let nextQuiz: string | null = null;

        await Promise.all(
          enrolledCourses.map(async (course) => {
            const [quizRes, assignmentRes] = await Promise.all([
              api
                .get(`/quizzes/course/${course._id}`)
                .catch(() => ({ data: [] })),
              api.get(`/assignments/${course._id}`).catch(() => ({ data: [] })),
            ]);

            const quizzes: QuizItem[] = quizRes.data || [];
            const assignments: Assignment[] = assignmentRes.data || [];

            const completedQuizzesInCourse = quizzes.filter((q) =>
              completedQuizIds.has(String(q._id)),
            ).length;
            const pendingQuizzesInCourse =
              quizzes.length - completedQuizzesInCourse;

            if (!nextQuiz) {
              const firstPendingQuiz = quizzes.find(
                (q) => !completedQuizIds.has(String(q._id)),
              );
              if (firstPendingQuiz) {
                nextQuiz = firstPendingQuiz.title;
              }
            }

            const codingInCourse = assignments.filter(
              (a) => a.type === "coding",
            ).length;
            const submittedAssignmentsInCourse = assignments.filter((a) =>
              submittedAssignmentIds.has(String(a._id)),
            ).length;

            totalCodingTasks += codingInCourse;
            totalPendingQuizzes += pendingQuizzesInCourse;

            const totalWork = quizzes.length + assignments.length;
            const completedWork =
              completedQuizzesInCourse + submittedAssignmentsInCourse;
            perCourseProgress[course._id] =
              totalWork > 0 ? Math.round((completedWork / totalWork) * 100) : 0;
          }),
        );

        setCodingTasksCount(totalCodingTasks);
        setPendingQuizzesCount(totalPendingQuizzes);
        setCourseProgress(perCourseProgress);
        setNextQuizTitle(nextQuiz || "No pending quizzes");
      } catch (e) {
        console.error("Failed to load student dashboard data", e);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const stats = useMemo(
    () => [
      {
        label: "Courses Enrolled",
        value: String(courses.length),
        icon: BookOpen,
        color: "bg-blue-500",
      },
      {
        label: "Coding Tasks",
        value: String(codingTasksCount),
        icon: Code,
        color: "bg-indigo-500",
      },
      {
        label: "Knowledge Score",
        value: `${Math.round(progress?.overall_mastery || 0)}%`,
        icon: Trophy,
        color: "bg-yellow-500",
      },
      {
        label: "Pending Quizzes",
        value: String(pendingQuizzesCount),
        icon: Clock,
        color: "bg-rose-500",
      },
    ],
    [
      courses.length,
      codingTasksCount,
      progress?.overall_mastery,
      pendingQuizzesCount,
    ],
  );

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <TopNav title="Student Dashboard" />

      <main className="flex-1 p-8">
        {loading && (
          <p className="text-sm text-gray-500 mb-4">
            Loading real-time dashboard data...
          </p>
        )}
        {!studentId && (
          <p className="text-sm text-amber-700 mb-4">
            Student session not found. Please log in as a student.
          </p>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stats.map((stat, i) => {
            const Icon = stat.icon;
            return (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                key={stat.label}
                className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between group hover:shadow-md transition-all"
              >
                <div>
                  <p className="text-sm font-medium text-gray-500 mb-1">
                    {stat.label}
                  </p>
                  <h3 className="text-3xl font-bold text-gray-900">
                    {stat.value}
                  </h3>
                </div>
                <div
                  className={`p-4 rounded-xl ${stat.color} bg-opacity-10 text-white shrink-0 group-hover:scale-110 transition-transform`}
                >
                  <Icon
                    className={`w-6 h-6 ${stat.color.replace("bg-", "text-")}`}
                  />
                </div>
              </motion.div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Active Courses */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-6"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-gray-900">
                Active Learning Paths
              </h3>
              <Link
                href="/dashboard/student/courses"
                className="text-sm font-medium text-blue-600 hover:text-blue-700"
              >
                View all
              </Link>
            </div>

            <div className="space-y-4">
              {courses.length === 0 ? (
                <div className="p-4 rounded-xl border-2 border-dashed border-gray-200 text-gray-500">
                  No enrolled courses yet. Join a course to see live progress.
                </div>
              ) : (
                courses.map((course, idx) => {
                  const p = courseProgress[course._id] ?? 0;
                  const color = colorClasses[idx % colorClasses.length];
                  return (
                    <div
                      key={course._id}
                      className="p-4 rounded-xl border border-gray-50 hover:bg-gray-50/50 transition-colors"
                    >
                      <div className="flex justify-between mb-2">
                        <span className="font-semibold text-gray-800">
                          {course.title}
                        </span>
                        <span className="text-sm font-bold text-gray-600">
                          {p}%
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2.5">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${p}%` }}
                          transition={{ duration: 1, ease: "easeOut" }}
                          className={`${color} h-2.5 rounded-full`}
                        ></motion.div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>

          {/* Up Next */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="bg-gradient-to-b from-blue-900 to-slate-900 rounded-2xl shadow-xl p-6 text-white"
          >
            <h3 className="text-lg font-bold mb-6">Agent Recommendations</h3>

            <div className="space-y-4">
              <div className="bg-white/10 backdrop-blur-sm p-4 rounded-xl border border-white/10 border-l-4 border-l-blue-400">
                <span className="text-xs font-bold text-blue-300 uppercase tracking-wider">
                  Up Next
                </span>
                <p className="font-semibold mt-1">{nextQuizTitle}</p>
                <div className="flex justify-between items-center mt-3">
                  <span className="text-xs text-gray-300">
                    From your enrolled courses
                  </span>
                  <Link
                    href="/dashboard/student/quizzes"
                    className="px-3 py-1 bg-white text-blue-900 text-xs font-bold rounded-lg hover:bg-blue-50 transition-colors"
                  >
                    Start
                  </Link>
                </div>
              </div>

              <div className="bg-white/10 backdrop-blur-sm p-4 rounded-xl border border-white/10 border-l-4 border-l-amber-400">
                <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                  Practice
                </span>
                <p className="font-semibold mt-1">
                  Review {progress?.weak_topics?.[0] || "your weakest topic"}
                </p>
                <p className="text-xs text-gray-300 mt-1">
                  Based on your real progress analytics
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        <StudentChatbot />
      </main>
    </div>
  );
}
