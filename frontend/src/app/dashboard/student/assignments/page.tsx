"use client";

import React, { useEffect, useState } from "react";
import TopNav from "@/components/layout/TopNav";
import { motion, AnimatePresence } from "framer-motion";
import {
  Code2,
  PenTool,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  Send,
  ChevronDown,
} from "lucide-react";
import { api } from "@/lib/api";

const STORAGE_KEY = "asc_student_id";

interface Assignment {
  _id: string;
  title: string;
  description: string;
  type: string;
  due_date: string;
}

type TabType = "pending" | "submitted";

export default function StudentAssignments() {
  const [studentId, setStudentId] = useState("");
  const [courses, setCourses] = useState<any[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [activeTab, setActiveTab] = useState<TabType>("pending");
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");

  // Submission state
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [codeInput, setCodeInput] = useState("");
  const [theoryInput, setTheoryInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submissionResults, setSubmissionResults] = useState<
    Record<string, { status: string; score?: number; feedback?: string }>
  >({});

  useEffect(() => {
    const sid = window.localStorage.getItem(STORAGE_KEY) || "";
    setStudentId(sid);
    loadCourses(sid);
  }, []);

  const loadCourses = async (sid: string) => {
    setLoading(true);
    try {
      let res;
      if (sid) {
        res = await api.get(`/courses/student/${sid}`);
      } else {
        res = await api.get("/courses/");
      }
      const courseList = res.data || [];
      setCourses(courseList);
      if (courseList.length > 0) {
        setSelectedCourseId(courseList[0]._id);
        await loadAssignments(courseList[0]._id);
      }
    } catch (e) {
      console.error("Load courses error", e);
    } finally {
      setLoading(false);
    }
  };

  const loadAssignments = async (courseId: string) => {
    try {
      const sid = window.localStorage.getItem(STORAGE_KEY) || "";
      const assgRes = await api.get(`/assignments/${courseId}`);
      const assgs = assgRes.data || [];

      let subs: any[] = [];
      if (sid) {
        try {
          const subRes = await api.get(`/assignments/student/${sid}`);
          subs = subRes.data || [];
        } catch (subError) {
          console.error("Load submissions error", subError);
        }
      }

      const subResults: Record<string, any> = {};
      subs.forEach((s: any) => {
        const assignmentIdRaw =
          s.assignment_id ??
          s.assignment?.id ??
          s.assignment?._id ??
          s.assignment;
        const assignmentId =
          assignmentIdRaw && typeof assignmentIdRaw === "object"
            ? assignmentIdRaw.$id || assignmentIdRaw.id || assignmentIdRaw._id
            : assignmentIdRaw;

        if (!assignmentId) return;

        subResults[String(assignmentId)] = {
          status: s.status,
          score: s.score,
          feedback: s.feedback,
        };
      });

      setSubmissionResults(subResults);
      setAssignments(assgs);
    } catch (e) {
      console.error("Load assignments error", e);
      setAssignments([]);
    }
  };

  const handleCourseChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const cid = e.target.value;
    setSelectedCourseId(cid);
    loadAssignments(cid);
  };

  const handleSubmitCode = async (assignmentId: string, type: string) => {
    const isCode = type === "coding";
    const textToSubmit = isCode ? codeInput : theoryInput;

    if (!textToSubmit.trim()) return;
    if (!studentId) {
      setStatus(
        "Student session missing. Join a course first from My Courses.",
      );
      return;
    }
    setSubmitting(true);
    setStatus("");
    try {
      const sid = studentId;
      const endpoint = isCode ? "submit-code" : "submit-theory";

      await api.post(`/assignments/${assignmentId}/${endpoint}`, {
        student_id: sid,
        [isCode ? "code" : "text"]: textToSubmit,
      });

      setSubmissionResults((prev) => ({
        ...prev,
        [assignmentId]: { status: "submitted" },
      }));

      if (isCode) setCodeInput("");
      else setTheoryInput("");

      setExpandedId(null);

      // Poll backend briefly to show real evaluated status/score when ready.
      const maxTries = 10;
      for (let i = 0; i < maxTries; i++) {
        try {
          const subRes = await api.get(`/assignments/student/${sid}`);
          const subs = subRes.data || [];
          const match = subs.find(
            (s: any) => String(s.assignment_id) === assignmentId,
          );
          if (
            match &&
            (match.status === "evaluated" || match.status === "failed")
          ) {
            setSubmissionResults((prev) => ({
              ...prev,
              [assignmentId]: {
                status: match.status,
                score: match.score,
                feedback: match.feedback,
              },
            }));
            break;
          }
        } catch (pollError) {
          console.error("Polling submission status failed", pollError);
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
    } catch (e) {
      console.error("Submission error", e);
      setStatus("Submission failed. Please try again.");
      setSubmissionResults((prev) => ({
        ...prev,
        [assignmentId]: { status: "failed" },
      }));
    } finally {
      setSubmitting(false);
    }
  };

  const pendingAssignments = assignments.filter(
    (a) => !submissionResults[a._id],
  );
  const submittedAssignments = assignments.filter(
    (a) => !!submissionResults[a._id],
  );

  const displayedAssignments =
    activeTab === "pending" ? pendingAssignments : submittedAssignments;

  const getDueStatus = (dueDate: string) => {
    const due = new Date(dueDate);
    const now = new Date();
    const diff = due.getTime() - now.getTime();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    if (days < 0) return { label: "Overdue", color: "text-red-600 bg-red-50" };
    if (days <= 2)
      return { label: `${days}d left`, color: "text-amber-600 bg-amber-50" };
    return {
      label: due.toLocaleDateString(),
      color: "text-gray-600 bg-gray-100",
    };
  };

  const getStatusBadge = (status: string, score?: number) => {
    switch (status) {
      case "pending":
      case "submitted":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-600 text-xs font-bold rounded-full">
            <Loader2 className="w-3 h-3 animate-spin" /> Evaluating
          </span>
        );
      case "evaluated":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-full">
            <CheckCircle2 className="w-3 h-3" /> Score: {score}
          </span>
        );
      case "failed":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-50 text-red-600 text-xs font-bold rounded-full">
            <XCircle className="w-3 h-3" /> Failed
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto bg-gray-50">
      <TopNav title="Assignments" />

      <main className="flex-1 p-8 max-w-5xl mx-auto w-full">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              Coding Tasks &amp; Assessments
            </h2>
            <p className="text-gray-500 mt-1">
              Submit code solutions and view your evaluation results.
            </p>
          </div>

          {courses.length > 0 && (
            <select
              value={selectedCourseId}
              onChange={handleCourseChange}
              className="px-4 py-2 bg-white border border-gray-200 rounded-xl shadow-sm font-semibold text-gray-800 outline-none focus:ring-2 focus:ring-blue-500"
            >
              {courses.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.title}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1 mb-8 w-fit">
          {(["pending", "submitted"] as TabType[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-5 py-2 rounded-lg text-sm font-bold transition-all ${
                activeTab === tab
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab === "pending"
                ? `Pending (${pendingAssignments.length})`
                : `Submitted (${submittedAssignments.length})`}
            </button>
          ))}
        </div>

        {status ? (
          <p className="mb-4 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            {status}
          </p>
        ) : null}

        {/* Content */}
        {loading ? (
          <div className="flex items-center justify-center py-20 text-gray-400">
            <Loader2 className="w-6 h-6 animate-spin mr-3" />
            Loading assignments...
          </div>
        ) : displayedAssignments.length === 0 ? (
          <div className="py-16 text-center border-2 border-dashed border-gray-200 rounded-2xl">
            <p className="text-gray-500 font-medium text-lg">
              {activeTab === "pending"
                ? "No pending assignments."
                : "No submissions yet."}
            </p>
            <p className="text-sm text-gray-400 mt-1">
              {activeTab === "pending"
                ? "You're all caught up!"
                : "Submit code on any pending assignment to see results here."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {displayedAssignments.map((assg, idx) => {
                const isExpanded = expandedId === assg._id;
                const result = submissionResults[assg._id];
                const dueStatus = getDueStatus(assg.due_date);

                return (
                  <motion.div
                    key={assg._id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden"
                  >
                    {/* Assignment Header */}
                    <div
                      className={`flex flex-col p-5 cursor-pointer hover:bg-gray-50/50 transition-colors ${
                        !result || result.feedback ? "cursor-pointer" : ""
                      }`}
                      onClick={() => {
                        if (!result || result.feedback) {
                          setExpandedId(isExpanded ? null : assg._id);
                        }
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div
                            className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                              assg.type === "coding"
                                ? "bg-indigo-50 text-indigo-600"
                                : "bg-emerald-50 text-emerald-600"
                            }`}
                          >
                            {assg.type === "coding" ? (
                              <Code2 className="w-5 h-5" />
                            ) : (
                              <PenTool className="w-5 h-5" />
                            )}
                          </div>
                          <div>
                            <h3 className="font-bold text-gray-900">
                              {assg.title}
                            </h3>
                            <p className="text-sm text-gray-500 line-clamp-1 mt-0.5">
                              {assg.description}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          {result ? (
                            getStatusBadge(result.status, result.score)
                          ) : (
                            <span
                              className={`text-xs font-bold px-2.5 py-1 rounded-full ${dueStatus.color}`}
                            >
                              <Clock className="w-3 h-3 inline mr-1" />
                              {dueStatus.label}
                            </span>
                          )}
                          {(!result || result.feedback) && (
                            <ChevronDown
                              className={`w-5 h-5 text-gray-400 transition-transform ${
                                isExpanded ? "rotate-180" : ""
                              }`}
                            />
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Editor / Content (expanded) */}
                    <AnimatePresence>
                      {isExpanded && !result && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="border-t border-gray-100 overflow-hidden"
                        >
                          <div className="p-5 bg-gray-50/50 space-y-4">
                            <div>
                              <p className="text-sm text-gray-600 bg-white p-3 rounded-lg border border-gray-200 mb-4 whitespace-pre-line leading-relaxed">
                                {assg.description}
                              </p>

                              <label className="text-sm font-bold text-gray-700 block mb-2">
                                {assg.type === "coding"
                                  ? "Your Code Solution"
                                  : "Your Essay / Answer"}
                              </label>

                              {assg.type === "coding" ? (
                                <textarea
                                  rows={10}
                                  value={codeInput}
                                  onChange={(e) => setCodeInput(e.target.value)}
                                  className="w-full font-mono text-sm px-4 py-3 bg-slate-900 text-green-400 border border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none placeholder:text-slate-600"
                                  placeholder={`# Write your ${assg.title} solution here...\ndef solution():\n    pass`}
                                  spellCheck={false}
                                />
                              ) : (
                                <textarea
                                  rows={8}
                                  value={theoryInput}
                                  onChange={(e) =>
                                    setTheoryInput(e.target.value)
                                  }
                                  className="w-full text-sm px-4 py-3 bg-white text-gray-900 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none placeholder:text-gray-400"
                                  placeholder={`Write your detailed text response here...`}
                                />
                              )}
                            </div>
                            <div className="flex justify-end">
                              <button
                                onClick={() =>
                                  handleSubmitCode(assg._id, assg.type)
                                }
                                disabled={
                                  submitting ||
                                  (assg.type === "coding"
                                    ? !codeInput.trim()
                                    : !theoryInput.trim())
                                }
                                className={`flex items-center gap-2 text-white px-6 py-2.5 rounded-xl font-bold shadow-sm transition-colors ${
                                  assg.type === "coding"
                                    ? "bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300"
                                    : "bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300"
                                }`}
                              >
                                {submitting ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <Send className="w-4 h-4" />
                                )}
                                {submitting
                                  ? "Submitting..."
                                  : "Submit for Evaluation"}
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      )}

                      {/* AI Feedback View */}
                      {isExpanded && result && result.feedback && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="border-t border-gray-100 overflow-hidden"
                        >
                          <div className="bg-emerald-50/50 p-6">
                            <h4 className="font-bold text-emerald-800 flex items-center gap-2 mb-2">
                              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                              AI Evaluation Feedback
                            </h4>
                            <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line bg-white p-4 rounded-xl border border-emerald-100/50 shadow-sm">
                              {result.feedback}
                            </p>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </main>
    </div>
  );
}
