"use client";

import React, { useState, useEffect } from "react";
import TopNav from "@/components/layout/TopNav";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Code2, PenTool, Eye, X, Loader2, RefreshCw } from "lucide-react";
import { api } from "@/lib/api";

export default function TeacherAssignments() {
  const [courses, setCourses] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);

  // Submissions viewing state
  const [viewingAssignment, setViewingAssignment] = useState<any | null>(null);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [submissionsLoading, setSubmissionsLoading] = useState(false);

  const [isCreating, setIsCreating] = useState(false);
  const [status, setStatus] = useState("");
  const [testCasesText, setTestCasesText] = useState(
    '[{"input": [2, 7, 11, 15, 9], "expected_output": [0, 1]}]',
  );
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    type: "coding",
    course_id: "",
    due_date: "",
  });

  useEffect(() => {
    fetchCourses();
  }, []);

  const fetchCourses = async () => {
    try {
      const res = await api.get("/courses/");
      setCourses(res.data);
      if (res.data.length > 0) {
        setFormData((f) => ({ ...f, course_id: res.data[0]._id }));
        fetchAssignments(res.data[0]._id);
      }
    } catch (e) {
      console.error("Failed to fetch courses", e);
    }
  };

  const fetchAssignments = async (courseId: string) => {
    try {
      const res = await api.get(`/assignments/${courseId}`);
      setAssignments(res.data);
    } catch (e) {
      console.error("Failed to fetch assignments", e);
    }
  };

  const handleCourseChange = (e: any) => {
    const courseId = e.target.value;
    setFormData({ ...formData, course_id: courseId });
    fetchAssignments(courseId);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let parsedTestCases = null;
      if (formData.type === "coding") {
        parsedTestCases = JSON.parse(testCasesText);
        if (!Array.isArray(parsedTestCases) || parsedTestCases.length === 0) {
          setStatus(
            "Provide at least one valid test case for coding evaluation.",
          );
          return;
        }
      }

      await api.post("/assignments/", {
        ...formData,
        due_date: new Date(formData.due_date).toISOString(),
        test_cases: formData.type === "coding" ? parsedTestCases : null,
      });
      setIsCreating(false);
      setStatus("");
      fetchAssignments(formData.course_id);
    } catch (error) {
      console.error("Error creating assignment", error);
      setStatus("Failed to create assignment. Check test case JSON format.");
    }
  };

  const handleViewSubmissions = async (assignment: any) => {
    setViewingAssignment(assignment);
    setSubmissionsLoading(true);
    try {
      const res = await api.get(`/assignments/${assignment._id}/submissions`);
      setSubmissions(res.data);
    } catch (error) {
      console.error("Failed to fetch submissions", error);
    } finally {
      setSubmissionsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto bg-gray-50 border-gray-100">
      <TopNav title="Assignments & Assessments" />
      <main className="flex-1 p-8 max-w-6xl mx-auto w-full">
        {status ? (
          <p className="mb-4 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            {status}
          </p>
        ) : null}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              Manage Assessments
            </h2>
            <p className="text-gray-500">
              Create coding tasks and theory essays.
            </p>
          </div>
          <button
            onClick={() => setIsCreating(!isCreating)}
            className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-semibold shadow-sm transition-all"
          >
            <Plus className="w-5 h-5" />
            <span>{isCreating ? "Cancel" : "Create Assignment"}</span>
          </button>
        </div>

        {/* Global Filter */}
        <div className="mb-6 flex space-x-4">
          <select
            value={formData.course_id}
            onChange={handleCourseChange}
            className="px-4 py-2 bg-white border border-gray-200 rounded-lg shadow-sm font-semibold text-gray-800 outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {courses.length === 0 && (
              <option value="">No Courses Available</option>
            )}
            {courses.map((c) => (
              <option key={c._id} value={c._id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>

        {/* Create Assignment Form */}
        {isCreating && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={handleSubmit}
            className="bg-white p-6 rounded-2xl shadow-sm border border-indigo-100 mb-8 overflow-hidden"
          >
            <div className="grid grid-cols-2 gap-6">
              <div className="col-span-2 md:col-span-1">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  className="w-full px-4 py-2 text-gray-900 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type
                </label>
                <select
                  required
                  value={formData.type}
                  onChange={(e) =>
                    setFormData({ ...formData, type: e.target.value })
                  }
                  className="w-full px-4 py-2 text-gray-900 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option value="coding">Coding Evaluation</option>
                  <option value="theory">Theory Document</option>
                </select>
              </div>
              <div className="col-span-2 md:col-span-1">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Due Date
                </label>
                <input
                  type="datetime-local"
                  required
                  value={formData.due_date}
                  onChange={(e) =>
                    setFormData({ ...formData, due_date: e.target.value })
                  }
                  className="w-full px-4 py-2 text-gray-900 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description / Task Prompt
                </label>
                <textarea
                  required
                  rows={3}
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className="w-full px-4 py-2 text-gray-900 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                ></textarea>
              </div>

              {formData.type === "coding" && (
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Test Cases (JSON Array)
                  </label>
                  <textarea
                    rows={4}
                    value={testCasesText}
                    onChange={(e) => setTestCasesText(e.target.value)}
                    className="w-full px-4 py-2 font-mono text-xs text-gray-900 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder='[{"input": [1,2], "expected_output": 3}]'
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Format: each object should include{" "}
                    <span className="font-mono">input</span> (array or value)
                    and <span className="font-mono">expected_output</span>.
                  </p>
                </div>
              )}
              <div className="col-span-2 flex justify-end">
                <button
                  type="submit"
                  className="bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-2 rounded-lg font-semibold shadow-sm transition-colors"
                >
                  Publish
                </button>
              </div>
            </div>
          </motion.form>
        )}

        {/* Display Assignments */}
        <div className="space-y-4">
          {assignments.length === 0 ? (
            <div className="p-8 border-2 border-dashed border-gray-200 rounded-2xl text-center text-gray-500 font-medium">
              No assignments found for this course.
            </div>
          ) : (
            assignments.map((assg) => (
              <motion.div
                whileHover={{ x: 4 }}
                key={assg._id}
                className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between"
              >
                <div className="flex items-center space-x-4">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center ${assg.type === "coding" ? "bg-indigo-50 text-indigo-600" : "bg-emerald-50 text-emerald-600"}`}
                  >
                    {assg.type === "coding" ? <Code2 /> : <PenTool />}
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900">{assg.title}</h3>
                    <p className="text-sm text-gray-500 line-clamp-1">
                      {assg.description}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                    Due Date
                  </span>
                  <p className="text-sm font-semibold text-rose-600 mb-2">
                    {assg.due_date
                      ? new Date(assg.due_date).toLocaleDateString()
                      : "N/A"}
                  </p>
                  <button
                    onClick={() => handleViewSubmissions(assg)}
                    className="flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition-colors"
                  >
                    <Eye className="w-4 h-4" />
                    Submissions
                  </button>
                </div>
              </motion.div>
            ))
          )}
        </div>

        {/* Submissions Modal */}
        <AnimatePresence>
          {viewingAssignment && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ y: 20, scale: 0.95 }}
                animate={{ y: 0, scale: 1 }}
                exit={{ y: 20, scale: 0.95 }}
                className="bg-gray-50 rounded-2xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl"
              >
                {/* Header */}
                <div className="flex items-center justify-between p-6 bg-white border-b border-gray-100">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">
                      {viewingAssignment.title}{" "}
                      <span className="text-gray-500 font-normal text-base ml-2">
                        — Submissions
                      </span>
                    </h3>
                  </div>
                  <button
                    onClick={() => setViewingAssignment(null)}
                    className="p-2 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-full transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Content */}
                <div className="p-6 overflow-y-auto flex-1">
                  {submissionsLoading ? (
                    <div className="flex items-center justify-center py-20 text-gray-400">
                      <Loader2 className="w-8 h-8 animate-spin" />
                    </div>
                  ) : submissions.length === 0 ? (
                    <div className="text-center py-16 text-gray-400">
                      <p className="font-medium text-lg">No submissions yet.</p>
                      <p className="text-sm mt-1">
                        Students haven't completed this assignment.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {submissions.map((sub, i) => (
                        <div
                          key={i}
                          className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden"
                        >
                          <div className="flex justify-between items-center p-4 border-b border-gray-50 bg-gray-50/50">
                            <div>
                              <p className="font-bold text-gray-900">
                                {sub.student_name || "Student"}
                              </p>
                              <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest mt-0.5">
                                Status: {sub.status}
                              </p>
                            </div>
                            <div className="text-right">
                              <span
                                className={`inline-flex items-center justify-center px-3 py-1 rounded-full text-xs font-bold ${
                                  (sub.score || 0) >= 60
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-red-100 text-red-700"
                                }`}
                              >
                                Score: {sub.score || 0}/100
                              </span>
                            </div>
                          </div>

                          <div className="p-4 space-y-4">
                            {/* Submitted Content */}
                            <div>
                              <h4 className="text-xs font-bold uppercase text-gray-400 mb-2">
                                Submitted{" "}
                                {viewingAssignment.type === "coding"
                                  ? "Code"
                                  : "Essay"}
                              </h4>
                              <div className="bg-slate-50 border border-slate-200 p-4 rounded-lg text-sm font-mono text-slate-800 overflow-x-auto max-h-48 overflow-y-auto whitespace-pre-wrap">
                                {sub.code ||
                                  sub.theory_answer ||
                                  "No content provided."}
                              </div>
                            </div>

                            {/* AI Feedback */}
                            {sub.feedback && (
                              <div>
                                <h4 className="text-xs font-bold uppercase text-emerald-600 mb-2">
                                  AI Grading Feedback
                                </h4>
                                <div className="bg-emerald-50/50 border border-emerald-100 p-4 rounded-lg text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                                  {sub.feedback}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
