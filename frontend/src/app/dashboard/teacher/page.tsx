"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import TopNav from "@/components/layout/TopNav";
import { motion } from "framer-motion";
import {
  BookOpen,
  Users,
  Activity,
  AlertCircle,
  Loader2,
  Download,
} from "lucide-react";
import { api } from "@/lib/api";

interface Overview {
  total_students: number;
  average_knowledge_score: number;
  total_quiz_submissions: number;
  total_enrollments: number;
}

interface Weakness {
  topic: string;
  average_score: number;
  student_count: number;
}

interface DashboardSummary {
  active_courses: number;
  submissions_today: number;
  needs_review: number;
  overview: Overview;
  weaknesses: Weakness[];
  recent_evaluations: EvaluationRow[];
  review_queue?: ReviewQueueItem[];
  at_risk_students?: AtRiskStudent[];
  course_breakdown?: CourseBreakdown[];
  sla?: {
    avg_evaluation_age_hours: number;
    pending_over_24h: number;
    evaluated_count: number;
  };
}

interface ReviewQueueItem {
  submission_id: string;
  assignment_id?: string;
  assignment_title: string;
  course_id?: string;
  course_title: string;
  student_name: string;
  status: string;
  score?: number | null;
  submitted_at?: string;
  age_hours: number;
}

interface AtRiskStudent {
  student_id: string;
  name: string;
  overall_mastery: number;
  weak_topic_count: number;
  risk_score: number;
}

interface CourseBreakdown {
  course_id: string;
  course_title: string;
  assignments: number;
  quizzes: number;
  submissions: number;
  needs_review: number;
}

interface EvaluationRow {
  id: string;
  name: string;
  task: string;
  score: number | null;
  time: string;
  status: "Passed" | "Failed" | "Pending";
  submitted_at?: string;
}

export default function TeacherDashboard() {
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<Overview>({
    total_students: 0,
    average_knowledge_score: 0,
    total_quiz_submissions: 0,
    total_enrollments: 0,
  });
  const [weaknesses, setWeaknesses] = useState<Weakness[]>([]);
  const [recentEvaluations, setRecentEvaluations] = useState<EvaluationRow[]>(
    [],
  );
  const [submissionsToday, setSubmissionsToday] = useState(0);
  const [needsReview, setNeedsReview] = useState(0);
  const [activeCourses, setActiveCourses] = useState(0);
  const [reviewQueue, setReviewQueue] = useState<ReviewQueueItem[]>([]);
  const [atRiskStudents, setAtRiskStudents] = useState<AtRiskStudent[]>([]);
  const [courseBreakdown, setCourseBreakdown] = useState<CourseBreakdown[]>([]);
  const [sla, setSla] = useState({
    avg_evaluation_age_hours: 0,
    pending_over_24h: 0,
    evaluated_count: 0,
  });
  const [queueFilter, setQueueFilter] = useState<"all" | "pending" | "failed">(
    "all",
  );

  const formatRelativeTime = (iso?: string) => {
    if (!iso) return "unknown";
    const ts = new Date(iso).getTime();
    if (Number.isNaN(ts)) return "unknown";
    const diffMs = Date.now() - ts;
    const mins = Math.max(1, Math.floor(diffMs / 60000));
    if (mins < 60) return `${mins} mins ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} hrs ago`;
    const days = Math.floor(hours / 24);
    return `${days} days ago`;
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const summaryRes = await api
          .get("/analytics/teacher/dashboard-summary")
          .catch(() => ({ data: null }));

        const summary: DashboardSummary | null = summaryRes.data;
        if (summary) {
          setActiveCourses(summary.active_courses || 0);
          setSubmissionsToday(summary.submissions_today || 0);
          setNeedsReview(summary.needs_review || 0);
          setOverview(summary.overview || overview);
          setWeaknesses(summary.weaknesses || []);
          setReviewQueue(summary.review_queue || []);
          setAtRiskStudents(summary.at_risk_students || []);
          setCourseBreakdown(summary.course_breakdown || []);
          setSla(
            summary.sla || {
              avg_evaluation_age_hours: 0,
              pending_over_24h: 0,
              evaluated_count: 0,
            },
          );

          const rows = (summary.recent_evaluations || [])
            .slice(0, 6)
            .map((r) => ({
              ...r,
              time: formatRelativeTime(r.submitted_at),
            }));
          setRecentEvaluations(rows);
        }
      } catch (error) {
        console.error("Failed to load teacher dashboard", error);
      } finally {
        setLoading(false);
      }
    };

    load();
    const timer = window.setInterval(load, 60000);
    return () => window.clearInterval(timer);
  }, []);

  const stats = useMemo(
    () => [
      {
        label: "Active Courses",
        value: String(activeCourses),
        icon: BookOpen,
        color: "bg-purple-500",
      },
      {
        label: "Total Students",
        value: String(overview.total_students || 0),
        icon: Users,
        color: "bg-blue-500",
      },
      {
        label: "Submissions Today",
        value: String(submissionsToday),
        icon: Activity,
        color: "bg-emerald-500",
      },
      {
        label: "Needs Review",
        value: String(needsReview),
        icon: AlertCircle,
        color: "bg-amber-500",
      },
    ],
    [activeCourses, overview.total_students, submissionsToday, needsReview],
  );

  const topWeak = weaknesses[0];
  const filteredQueue = reviewQueue.filter((q) => {
    if (queueFilter === "all") return true;
    return q.status === queueFilter;
  });

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <TopNav title="Teacher Dashboard" />

      <main className="flex-1 p-8">
        {loading && (
          <div className="text-sm text-gray-500 mb-4 flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading live teacher dashboard data...
          </div>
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
                className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between group hover:shadow-md transition-all cursor-pointer"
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
          {/* Quick Actions & Recent Activity */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-6"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-gray-900">
                Recent Automated Evaluations
              </h3>
              <Link
                href="/dashboard/teacher/assignments"
                className="text-sm font-medium text-emerald-600 hover:text-emerald-700"
              >
                View all
              </Link>
            </div>

            <div className="space-y-0">
              {recentEvaluations.length === 0 ? (
                <div className="text-sm text-gray-500 py-6">
                  No recent submissions yet.
                </div>
              ) : (
                recentEvaluations.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between py-4 border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors px-2 rounded-lg"
                  >
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-600 text-sm">
                        {sub.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .slice(0, 2)}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-gray-900">
                          {sub.name}
                        </p>
                        <p className="text-xs text-gray-500">{sub.task}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${
                          sub.status === "Passed"
                            ? "bg-emerald-100 text-emerald-700"
                            : sub.status === "Failed"
                              ? "bg-rose-100 text-rose-700"
                              : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {sub.score !== null
                          ? `Score: ${sub.score}`
                          : sub.status}
                      </span>
                      <p className="text-xs text-gray-400 mt-1">{sub.time}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>

          {/* AI Insights */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="bg-gradient-to-b from-indigo-900 to-slate-900 rounded-2xl shadow-xl p-6 text-white"
          >
            <h3 className="text-lg font-bold mb-6 flex items-center">
              <span className="mr-2">✨</span> Analytics Agent Insights
            </h3>

            <div className="space-y-4">
              <div className="bg-white/10 backdrop-blur-sm p-4 rounded-xl border border-white/10">
                <span className="text-xs font-bold text-rose-300 uppercase tracking-wider">
                  Alert
                </span>
                <p className="text-sm font-medium mt-1">
                  {topWeak ? (
                    <>
                      {100 - topWeak.average_score}% of students are struggling
                      with{" "}
                      <span className="font-bold underline cursor-pointer hover:text-blue-300">
                        {topWeak.topic}
                      </span>
                      .
                    </>
                  ) : (
                    "No critical topic weakness detected yet."
                  )}
                </p>
                <Link
                  href="/dashboard/teacher/analytics"
                  className="mt-3 w-full py-2 bg-white/20 hover:bg-white/30 text-xs font-bold text-white rounded-lg transition-colors block text-center"
                >
                  Generate Remedial Quiz
                </Link>
              </div>

              <div className="bg-white/10 backdrop-blur-sm p-4 rounded-xl border border-white/10">
                <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                  Success
                </span>
                <p className="text-sm font-medium mt-1">
                  Current class average knowledge score is{" "}
                  {overview.average_knowledge_score}% across{" "}
                  {overview.total_students} students.
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.55 }}
            className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">
                Needs Review Queue
              </h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setQueueFilter("all")}
                  className={`px-2 py-1 rounded text-xs font-bold ${queueFilter === "all" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"}`}
                >
                  All
                </button>
                <button
                  onClick={() => setQueueFilter("pending")}
                  className={`px-2 py-1 rounded text-xs font-bold ${queueFilter === "pending" ? "bg-amber-600 text-white" : "bg-amber-100 text-amber-700"}`}
                >
                  Pending
                </button>
                <button
                  onClick={() => setQueueFilter("failed")}
                  className={`px-2 py-1 rounded text-xs font-bold ${queueFilter === "failed" ? "bg-rose-600 text-white" : "bg-rose-100 text-rose-700"}`}
                >
                  Failed
                </button>
              </div>
            </div>

            {filteredQueue.length === 0 ? (
              <p className="text-sm text-gray-500">
                No queue items for selected filter.
              </p>
            ) : (
              <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                {filteredQueue.slice(0, 12).map((q) => (
                  <div
                    key={q.submission_id}
                    className="border border-gray-100 rounded-lg p-3 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-sm font-semibold text-gray-900">
                        {q.assignment_title}
                      </p>
                      <p className="text-xs text-gray-500">
                        {q.student_name} • {q.course_title}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-bold text-gray-700">
                        {q.age_hours}h old
                      </p>
                      <p className="text-xs text-gray-500 capitalize">
                        {q.status}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6"
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-bold text-gray-900">SLA Metrics</h3>
              <div className="flex items-center gap-2">
                <a
                  href={`${process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000"}/api/v1/analytics/teacher/dashboard-report.pdf`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-1 rounded flex items-center gap-1"
                >
                  <Download className="w-3 h-3" /> Weekly PDF
                </a>
                <a
                  href={`${process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000"}/api/v1/analytics/teacher/dashboard-report.csv`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-bold text-blue-700 bg-blue-50 px-2 py-1 rounded flex items-center gap-1"
                >
                  <Download className="w-3 h-3" /> CSV
                </a>
              </div>
            </div>
            <div className="space-y-2 text-sm">
              <p className="text-gray-700">
                Avg evaluation age:{" "}
                <span className="font-bold">
                  {sla.avg_evaluation_age_hours}h
                </span>
              </p>
              <p className="text-gray-700">
                Pending over 24h:{" "}
                <span className="font-bold">{sla.pending_over_24h}</span>
              </p>
              <p className="text-gray-700">
                Evaluated records:{" "}
                <span className="font-bold">{sla.evaluated_count}</span>
              </p>
            </div>
            <div className="mt-4 pt-4 border-t border-gray-100">
              <h4 className="text-sm font-bold text-gray-900 mb-2">
                Intervention Assistant
              </h4>
              {weaknesses.slice(0, 3).map((w) => (
                <Link
                  key={w.topic}
                  href="/dashboard/teacher/analytics"
                  className="block text-xs mb-2 bg-amber-50 text-amber-800 px-2 py-1 rounded"
                >
                  Generate remedial plan for {w.topic}
                </Link>
              ))}
            </div>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.65 }}
            className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-6"
          >
            <h3 className="text-lg font-bold text-gray-900 mb-4">
              Course Drill-down
            </h3>
            {courseBreakdown.length === 0 ? (
              <p className="text-sm text-gray-500">
                No course drill-down data yet.
              </p>
            ) : (
              <div className="space-y-3">
                {courseBreakdown.map((c) => (
                  <div
                    key={c.course_id}
                    className="border border-gray-100 rounded-lg p-3"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-semibold text-gray-900">
                        {c.course_title}
                      </p>
                      <p className="text-xs text-gray-500">
                        Review: {c.needs_review}
                      </p>
                    </div>
                    <div className="grid grid-cols-4 gap-2 text-xs text-gray-600">
                      <p>
                        Assignments:{" "}
                        <span className="font-bold text-gray-800">
                          {c.assignments}
                        </span>
                      </p>
                      <p>
                        Quizzes:{" "}
                        <span className="font-bold text-gray-800">
                          {c.quizzes}
                        </span>
                      </p>
                      <p>
                        Submissions:{" "}
                        <span className="font-bold text-gray-800">
                          {c.submissions}
                        </span>
                      </p>
                      <p>
                        Needs Review:{" "}
                        <span className="font-bold text-gray-800">
                          {c.needs_review}
                        </span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6"
          >
            <h3 className="text-lg font-bold text-gray-900 mb-4">
              At-Risk Cohort
            </h3>
            {atRiskStudents.length === 0 ? (
              <p className="text-sm text-gray-500">
                No at-risk students detected.
              </p>
            ) : (
              <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
                {atRiskStudents.map((s) => (
                  <div
                    key={s.student_id}
                    className="border border-gray-100 rounded-lg p-2.5"
                  >
                    <p className="text-sm font-semibold text-gray-900">
                      {s.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      Mastery: {s.overall_mastery}% • Weak topics:{" "}
                      {s.weak_topic_count}
                    </p>
                    <p className="text-xs font-bold text-rose-700 mt-1">
                      Risk score: {s.risk_score}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </main>
    </div>
  );
}
