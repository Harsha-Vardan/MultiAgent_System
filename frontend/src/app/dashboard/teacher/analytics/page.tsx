"use client";

import React, { useEffect, useState } from "react";
import TopNav from "@/components/layout/TopNav";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  Brain,
  ClipboardCheck,
  TrendingUp,
  Sparkles,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  User,
  Eye,
} from "lucide-react";
import { api } from "@/lib/api";

interface Weakness {
  topic: string;
  average_score: number;
  student_count: number;
}

interface Overview {
  total_students: number;
  average_knowledge_score: number;
  total_quiz_submissions: number;
  total_enrollments: number;
}

interface StudentProgressSummary {
  student_id: string;
  name: string;
  overall_mastery: number;
  tracked_topics: number;
  quiz_submissions: number;
  weak_topics: string[];
}

interface StudentProgressDetail {
  student_id: string;
  name: string;
  overall_mastery: number;
  topic_progress: Array<{
    topic: string;
    mastery_score: number;
    mastery_level: string;
    trend: string;
  }>;
}

export default function TeacherAnalytics() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [weaknesses, setWeaknesses] = useState<Weakness[]>([]);
  const [loading, setLoading] = useState(true);

  // AI quiz generation state
  const [generatingFor, setGeneratingFor] = useState<string | null>(null);
  const [generatedQuizId, setGeneratedQuizId] = useState<string | null>(null);

  const [courses, setCourses] = useState<any[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>("");
  const [studentProgress, setStudentProgress] = useState<
    StudentProgressSummary[]
  >([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [selectedStudentDetail, setSelectedStudentDetail] =
    useState<StudentProgressDetail | null>(null);
  const [studentDetailLoading, setStudentDetailLoading] = useState(false);

  const loadStudentProgress = async (courseId?: string) => {
    setStudentsLoading(true);
    try {
      const res = await api.get("/analytics/teacher/students-progress", {
        params: courseId ? { course_id: courseId } : undefined,
      });
      setStudentProgress(res?.data?.students ?? []);
    } catch (e) {
      console.error("Failed to load per-student progress", e);
      setStudentProgress([]);
    } finally {
      setStudentsLoading(false);
    }
  };

  const loadStudentDetail = async (studentId: string) => {
    setStudentDetailLoading(true);
    try {
      const res = await api.get(`/analytics/student/${studentId}/progress`);
      setSelectedStudentDetail(res.data);
    } catch (e) {
      console.error("Failed to load student detail", e);
      setSelectedStudentDetail(null);
    } finally {
      setStudentDetailLoading(false);
    }
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [ovRes, wkRes, cRes] = await Promise.all([
          api.get("/analytics/class/overview").catch(() => null),
          api.get("/analytics/teacher/weaknesses").catch(() => null),
          api.get("/courses/").catch(() => null),
        ]);
        setOverview(
          ovRes?.data ?? {
            total_students: 0,
            average_knowledge_score: 0,
            total_quiz_submissions: 0,
            total_enrollments: 0,
          },
        );
        setWeaknesses(wkRes?.data?.weaknesses ?? []);
        if (cRes?.data?.length > 0) {
          setCourses(cRes!.data);
          const firstCourseId = cRes!.data[0]._id;
          setSelectedCourseId(firstCourseId);
          await loadStudentProgress(firstCourseId);
        } else {
          await loadStudentProgress();
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (!selectedCourseId) return;
    loadStudentProgress(selectedCourseId);
  }, [selectedCourseId]);

  const generateRemedialQuiz = async (topic: string) => {
    if (!selectedCourseId) {
      alert("No course found. Create a course first.");
      return;
    }
    setGeneratingFor(topic);
    setGeneratedQuizId(null);
    try {
      const res = await api.post("/quizzes/ai-generate", {
        course_id: selectedCourseId,
        topic,
        title: `Remedial Quiz: ${topic}`,
      });
      setGeneratedQuizId(res.data.quiz_id);
    } catch (e) {
      console.error("Failed to generate quiz", e);
    } finally {
      setGeneratingFor(null);
    }
  };

  const getScoreColor = (score: number) => {
    if (score < 50)
      return {
        bar: "from-rose-500 to-rose-600",
        badge: "bg-rose-100 text-rose-700",
        label: "Critical",
      };
    if (score < 70)
      return {
        bar: "from-amber-400 to-amber-500",
        badge: "bg-amber-100 text-amber-700",
        label: "At Risk",
      };
    return {
      bar: "from-emerald-400 to-emerald-500",
      badge: "bg-emerald-100 text-emerald-700",
      label: "Good",
    };
  };

  const statCards = overview
    ? [
        {
          label: "Total Students",
          value: overview.total_students,
          icon: Users,
          color: "bg-blue-500",
          textColor: "text-blue-600",
          bg: "bg-blue-50",
        },
        {
          label: "Avg Knowledge Score",
          value: `${overview.average_knowledge_score}%`,
          icon: Brain,
          color: "bg-violet-500",
          textColor: "text-violet-600",
          bg: "bg-violet-50",
        },
        {
          label: "Quiz Submissions",
          value: overview.total_quiz_submissions,
          icon: ClipboardCheck,
          color: "bg-emerald-500",
          textColor: "text-emerald-600",
          bg: "bg-emerald-50",
        },
        {
          label: "Total Enrollments",
          value: overview.total_enrollments,
          icon: TrendingUp,
          color: "bg-amber-500",
          textColor: "text-amber-600",
          bg: "bg-amber-50",
        },
      ]
    : [];

  return (
    <div className="flex flex-col h-full overflow-y-auto bg-gray-50">
      <TopNav title="Global Analytics" />

      <main className="flex-1 p-8 max-w-7xl mx-auto w-full">
        {/* Header */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900">
            Class Performance Intelligence
          </h2>
          <p className="text-gray-500 mt-1">
            AI-powered weakness detection and remedial quiz generation.
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-24 text-gray-400">
            <Loader2 className="w-6 h-6 animate-spin mr-3" />
            Loading analytics...
          </div>
        ) : (
          <>
            {/* Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
              {statCards.map((card, i) => {
                const Icon = card.icon;
                return (
                  <motion.div
                    key={card.label}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.08 }}
                    className="bg-white rounded-2xl border border-gray-100 p-6 flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow"
                  >
                    <div
                      className={`w-12 h-12 rounded-xl ${card.bg} flex items-center justify-center shrink-0`}
                    >
                      <Icon className={`w-6 h-6 ${card.textColor}`} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                        {card.label}
                      </p>
                      <p className="text-2xl font-black text-gray-900">
                        {card.value}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Weakness Chart + AI Action Panel */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Bar Chart Panel */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.35 }}
                className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-6 shadow-sm"
              >
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">
                      Topic-Level Weakness Map
                    </h3>
                    <p className="text-sm text-gray-500 mt-0.5">
                      Average proficiency scores across all enrolled students
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-semibold">
                    <span className="flex items-center gap-1 text-rose-600">
                      <span className="w-3 h-3 rounded-full bg-rose-500 inline-block" />
                      Critical (&lt;50)
                    </span>
                    <span className="flex items-center gap-1 text-amber-600">
                      <span className="w-3 h-3 rounded-full bg-amber-400 inline-block" />
                      At Risk
                    </span>
                    <span className="flex items-center gap-1 text-emerald-600">
                      <span className="w-3 h-3 rounded-full bg-emerald-400 inline-block" />
                      Good
                    </span>
                  </div>
                </div>

                {weaknesses.length === 0 ? (
                  <div className="py-12 text-center text-gray-400">
                    <Brain className="w-10 h-10 mx-auto mb-3 opacity-40" />
                    <p className="font-medium">No knowledge data yet.</p>
                    <p className="text-sm mt-1">
                      Data appears as students submit assignments and quizzes.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {weaknesses.map((w, i) => {
                      const colors = getScoreColor(w.average_score);
                      return (
                        <motion.div
                          key={w.topic}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.4 + i * 0.07 }}
                        >
                          <div className="flex justify-between items-center mb-1.5">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-gray-800">
                                {w.topic}
                              </span>
                              <span
                                className={`text-xs px-2 py-0.5 rounded-full font-bold ${colors.badge}`}
                              >
                                {colors.label}
                              </span>
                            </div>
                            <span className="text-sm font-bold text-gray-600">
                              {w.average_score}%{" "}
                              <span className="text-gray-400 font-normal text-xs">
                                ({w.student_count} students)
                              </span>
                            </span>
                          </div>
                          <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${w.average_score}%` }}
                              transition={{
                                duration: 1.2,
                                delay: 0.5 + i * 0.07,
                                ease: "easeOut",
                              }}
                              className={`h-full rounded-full bg-gradient-to-r ${colors.bar}`}
                            />
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </motion.div>

              {/* AI Action Panel */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="bg-gradient-to-b from-slate-900 to-indigo-950 rounded-2xl border border-slate-800 p-6 shadow-xl text-white"
              >
                <h3 className="text-lg font-bold mb-1 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-yellow-300" />
                  AI Remedial Actions
                </h3>
                <p className="text-sm text-slate-400 mb-5">
                  Generate a targeted quiz for any struggling topic instantly.
                </p>

                {/* Course selector */}
                {courses.length > 0 && (
                  <div className="mb-4">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                      Target Course
                    </label>
                    <select
                      value={selectedCourseId}
                      onChange={(e) => setSelectedCourseId(e.target.value)}
                      className="w-full px-3 py-2 bg-white/10 border border-white/10 text-white rounded-lg text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {courses.map((c) => (
                        <option
                          key={c._id}
                          value={c._id}
                          className="text-gray-900"
                        >
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <AnimatePresence>
                  {generatedQuizId && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="mb-4 p-3 bg-emerald-500/20 border border-emerald-500/30 rounded-xl text-sm"
                    >
                      <div className="flex items-center gap-2 font-bold text-emerald-300">
                        <CheckCircle2 className="w-4 h-4" />
                        Quiz Created!
                      </div>
                      <p className="text-emerald-400/80 text-xs mt-1 break-all">
                        ID: {generatedQuizId}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="space-y-3">
                  {weaknesses
                    .filter((w) => w.average_score < 70)
                    .map((w) => {
                      const colors = getScoreColor(w.average_score);
                      return (
                        <div
                          key={w.topic}
                          className="bg-white/5 border border-white/10 rounded-xl p-4"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-semibold text-sm">
                              {w.topic}
                            </span>
                            <span
                              className={`text-xs px-2 py-0.5 rounded-full font-bold ${colors.badge}`}
                            >
                              {w.average_score}%
                            </span>
                          </div>
                          <button
                            onClick={() => generateRemedialQuiz(w.topic)}
                            disabled={!!generatingFor}
                            className="w-full flex items-center justify-center gap-2 py-2 bg-white/10 hover:bg-white/20 disabled:opacity-50 text-xs font-bold text-white rounded-lg transition-colors"
                          >
                            {generatingFor === w.topic ? (
                              <>
                                <Loader2 className="w-3 h-3 animate-spin" />
                                Generating...
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-3 h-3 text-yellow-300" />
                                Generate Remedial Quiz
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}

                  {weaknesses.length === 0 && (
                    <div className="text-center py-4 text-slate-400 text-sm">
                      <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      Topics with weak scores will appear here.
                    </div>
                  )}
                </div>
              </motion.div>
            </div>

            {/* Per-student tracker */}
            <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6 }}
                className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-6 shadow-sm"
              >
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">
                      Per-Student Progress Tracker
                    </h3>
                    <p className="text-sm text-gray-500 mt-0.5">
                      Track each student instead of only cumulative class
                      values.
                    </p>
                  </div>
                  <span className="text-xs font-bold bg-slate-100 text-slate-600 px-2 py-1 rounded-full">
                    {studentProgress.length} students
                  </span>
                </div>

                {studentsLoading ? (
                  <div className="flex items-center justify-center py-12 text-gray-400">
                    <Loader2 className="w-5 h-5 animate-spin mr-2" />
                    Loading student progress...
                  </div>
                ) : studentProgress.length === 0 ? (
                  <div className="py-10 text-center text-gray-400 border-2 border-dashed border-gray-100 rounded-xl">
                    <User className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    No student progress found for this course.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {studentProgress.map((s) => (
                      <div
                        key={s.student_id}
                        className="border border-gray-100 rounded-xl p-4 hover:bg-gray-50 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-3 mb-2">
                          <div>
                            <p className="font-semibold text-gray-900">
                              {s.name}
                            </p>
                            <p className="text-xs text-gray-500">
                              ID: {s.student_id}
                            </p>
                          </div>
                          <button
                            onClick={() => loadStudentDetail(s.student_id)}
                            className="text-xs font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            View Details
                          </button>
                        </div>
                        <div className="grid grid-cols-3 gap-3 text-sm">
                          <div>
                            <p className="text-gray-400 text-[11px] uppercase font-bold tracking-wider">
                              Mastery
                            </p>
                            <p className="font-bold text-gray-800">
                              {s.overall_mastery}%
                            </p>
                          </div>
                          <div>
                            <p className="text-gray-400 text-[11px] uppercase font-bold tracking-wider">
                              Tracked Topics
                            </p>
                            <p className="font-bold text-gray-800">
                              {s.tracked_topics}
                            </p>
                          </div>
                          <div>
                            <p className="text-gray-400 text-[11px] uppercase font-bold tracking-wider">
                              Quiz Submissions
                            </p>
                            <p className="font-bold text-gray-800">
                              {s.quiz_submissions}
                            </p>
                          </div>
                        </div>
                        {s.weak_topics.length > 0 && (
                          <p className="text-xs text-amber-700 mt-2">
                            Weak topics: {s.weak_topics.join(", ")}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.65 }}
                className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm"
              >
                <h3 className="text-lg font-bold text-gray-900 mb-1">
                  Student Topic Breakdown
                </h3>
                <p className="text-sm text-gray-500 mb-4">
                  Select a student to inspect topic-level mastery.
                </p>

                {studentDetailLoading ? (
                  <div className="flex items-center justify-center py-10 text-gray-400">
                    <Loader2 className="w-5 h-5 animate-spin mr-2" />
                    Loading details...
                  </div>
                ) : !selectedStudentDetail ? (
                  <div className="py-10 text-center text-gray-400 border-2 border-dashed border-gray-100 rounded-xl">
                    Click View Details on a student.
                  </div>
                ) : (
                  <div>
                    <div className="mb-3">
                      <p className="font-semibold text-gray-900">
                        {selectedStudentDetail.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        Overall Mastery: {selectedStudentDetail.overall_mastery}
                        %
                      </p>
                    </div>
                    <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                      {selectedStudentDetail.topic_progress.map((tp) => (
                        <div
                          key={tp.topic}
                          className="border border-gray-100 rounded-lg p-2.5"
                        >
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-gray-800">
                              {tp.topic}
                            </p>
                            <p className="text-xs font-bold text-gray-700">
                              {tp.mastery_score}%
                            </p>
                          </div>
                          <p className="text-[11px] text-gray-500 mt-0.5">
                            Level: {tp.mastery_level} · Trend: {tp.trend}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
