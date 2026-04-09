"use client";

import React, { useState, useEffect, useCallback } from "react";
import TopNav from "@/components/layout/TopNav";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Book,
  Trash2,
  ChevronRight,
  Tag,
  X,
  Loader2,
  CheckCircle2,
  ArrowLeft,
  Sparkles,
  Copy,
  FileText,
  Link2,
  ListPlus,
} from "lucide-react";
import { api } from "@/lib/api";
import { getAuthUser } from "@/lib/auth";

interface Course {
  _id: string;
  title: string;
  description: string;
}

interface Material {
  title: string;
  url: string;
  type: string;
}

interface Topic {
  _id: string;
  title: string;
  description?: string;
  course_id: string;
  materials?: Material[];
}

export default function TeacherCourses() {
  const [teacherId, setTeacherId] = useState<string>("");
  const [status, setStatus] = useState<string>("");
  const [courses, setCourses] = useState<Course[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState({ title: "", description: "" });
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Topics panel state
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [topicsLoading, setTopicsLoading] = useState(false);
  const [topicForm, setTopicForm] = useState({ title: "", description: "" });
  const [topicDeleting, setTopicDeleting] = useState<string | null>(null);
  const [topicAdding, setTopicAdding] = useState(false);
  const [topicSuccess, setTopicSuccess] = useState(false);

  // Materials state
  const [activeTopicId, setActiveTopicId] = useState<string | null>(null);
  const [materialForm, setMaterialForm] = useState({ title: "", url: "" });
  const [materialAdding, setMaterialAdding] = useState(false);
  const [uploadType, setUploadType] = useState<"link" | "file">("link");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // AI Quiz generation state
  const [aiQuizCourseId, setAiQuizCourseId] = useState<string | null>(null);
  const [aiQuizTopic, setAiQuizTopic] = useState("");
  const [aiQuizGenerating, setAiQuizGenerating] = useState(false);
  const [aiQuizStatus, setAiQuizStatus] = useState<
    "idle" | "started" | "completed" | "failed"
  >("idle");
  const [aiQuizResult, setAiQuizResult] = useState<string | null>(null);
  const [topicQuizGeneratingId, setTopicQuizGeneratingId] = useState<
    string | null
  >(null);
  const [topicQuizMessages, setTopicQuizMessages] = useState<
    Record<string, { type: "started" | "completed" | "failed"; text: string }>
  >({});

  const handleGenerateAIQuiz = async (courseId: string) => {
    if (!aiQuizTopic.trim()) return;
    setAiQuizGenerating(true);
    setAiQuizStatus("started");
    setAiQuizResult(null);
    try {
      const res = await api.post("/quizzes/ai-generate", {
        course_id: courseId,
        topic: aiQuizTopic,
      });
      setAiQuizStatus("completed");
      setAiQuizResult(`Completed creating quiz. Quiz ID: ${res.data.quiz_id}`);
      setAiQuizTopic("");
    } catch (error) {
      console.error("AI Quiz error", error);
      setAiQuizStatus("failed");
      setAiQuizResult("Failed creating quiz. Please try again.");
    } finally {
      setAiQuizGenerating(false);
    }
  };

  const handleGenerateTopicAIQuiz = async (topic: Topic) => {
    if (!selectedCourse) return;

    setTopicQuizGeneratingId(topic._id);
    setTopicQuizMessages((prev) => ({
      ...prev,
      [topic._id]: {
        type: "started",
        text: `Started creating quiz for ${topic.title}...`,
      },
    }));

    try {
      const res = await api.post("/quizzes/ai-generate", {
        course_id: selectedCourse._id,
        topic: topic.title,
      });
      setTopicQuizMessages((prev) => ({
        ...prev,
        [topic._id]: {
          type: "completed",
          text: `Completed creating quiz for ${topic.title}. Quiz ID: ${res.data.quiz_id}`,
        },
      }));
    } catch (error) {
      console.error("Topic AI Quiz error", error);
      setTopicQuizMessages((prev) => ({
        ...prev,
        [topic._id]: {
          type: "failed",
          text: `Failed creating quiz for ${topic.title}. Please try again.`,
        },
      }));
    } finally {
      setTopicQuizGeneratingId((prev) => (prev === topic._id ? null : prev));
    }
  };

  const fetchCourses = useCallback(async () => {
    try {
      const res = await api.get("/courses/");
      setCourses(res.data);
    } catch (e) {
      console.error("Failed to fetch courses", e);
    }
  }, []);

  useEffect(() => {
    const authUser = getAuthUser();
    if (authUser?.role === "teacher" || authUser?.role === "admin") {
      setTeacherId(authUser.id);
      setStatus("");
    } else {
      setStatus("Teacher session not found. Please log in as a teacher.");
    }
    fetchCourses();
  }, [fetchCourses]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherId) {
      setStatus("Teacher session not found. Please log in as a teacher.");
      return;
    }
    try {
      await api.post("/courses/", {
        title: formData.title,
        description: formData.description,
        teacher_id: teacherId,
      });
      setFormData({ title: "", description: "" });
      setIsCreating(false);
      setStatus("");
      fetchCourses();
    } catch (error) {
      console.error("Error creating course", error);
      setStatus(
        "Failed to create course. Ensure your teacher account is valid.",
      );
    }
  };

  const handleDeleteCourse = async (courseId: string) => {
    if (!confirm("Delete this course and all its topics?")) return;
    setDeletingId(courseId);
    try {
      await api.delete(`/courses/${courseId}`);
      setCourses((prev) => prev.filter((c) => c._id !== courseId));
      if (selectedCourse?._id === courseId) setSelectedCourse(null);
    } catch (error) {
      console.error("Error deleting course", error);
    } finally {
      setDeletingId(null);
    }
  };

  // --- Topics Panel ---
  const openTopicsPanel = async (course: Course) => {
    setSelectedCourse(course);
    setTopicForm({ title: "", description: "" });
    setTopicsLoading(true);
    try {
      const res = await api.get(`/courses/${course._id}/topics`);
      setTopics(res.data);
    } catch (e) {
      console.error("Failed to fetch topics", e);
      setTopics([]);
    } finally {
      setTopicsLoading(false);
    }
  };

  const handleAddTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse) return;
    setTopicAdding(true);
    try {
      const res = await api.post(`/courses/${selectedCourse._id}/topics`, {
        title: topicForm.title,
        description: topicForm.description || null,
      });
      setTopics((prev) => [...prev, res.data]);
      setTopicForm({ title: "", description: "" });
      setTopicSuccess(true);
      setTimeout(() => setTopicSuccess(false), 2000);
    } catch (error) {
      console.error("Error adding topic", error);
    } finally {
      setTopicAdding(false);
    }
  };

  const handleDeleteTopic = async (topicId: string) => {
    if (!selectedCourse) return;
    setTopicDeleting(topicId);
    try {
      await api.delete(`/courses/${selectedCourse._id}/topics/${topicId}`);
      setTopics((prev) => prev.filter((t) => t._id !== topicId));
    } catch (error) {
      console.error("Error deleting topic", error);
    } finally {
      setTopicDeleting(null);
    }
  };

  const handleAddMaterial = async (e: React.FormEvent, topicId: string) => {
    e.preventDefault();
    if (!selectedCourse) return;

    if (uploadType === "link" && (!materialForm.title || !materialForm.url))
      return;
    if (uploadType === "file" && !selectedFile) return;

    setMaterialAdding(true);
    try {
      let res;
      if (uploadType === "file" && selectedFile) {
        const formData = new FormData();
        formData.append("file", selectedFile);
        formData.append("topic_title", materialForm.title || selectedFile.name);

        res = await api.post(
          `/courses/${selectedCourse._id}/topics/${topicId}/upload-material`,
          formData,
          {
            headers: { "Content-Type": "multipart/form-data" },
          },
        );
      } else {
        res = await api.post(
          `/courses/${selectedCourse._id}/topics/${topicId}/materials`,
          {
            title: materialForm.title,
            url: materialForm.url,
            type: "link",
          },
        );
      }

      // Update local state topic
      setTopics((prev) => prev.map((t) => (t._id === topicId ? res.data : t)));
      setMaterialForm({ title: "", url: "" });
      setSelectedFile(null);
      setActiveTopicId(null);
    } catch (e) {
      console.error("Error adding material", e);
      alert("Failed to upload material. Only PDFs are allowed.");
    } finally {
      setMaterialAdding(false);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto bg-gray-50">
      <TopNav title="Course Management" />

      <main className="flex-1 p-8 max-w-7xl mx-auto w-full">
        {status ? (
          <p className="mb-4 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            {status}
          </p>
        ) : null}
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              {selectedCourse ? (
                <button
                  onClick={() => setSelectedCourse(null)}
                  className="flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                  <span className="text-gray-400">Courses</span>
                  <ChevronRight className="w-4 h-4 text-gray-300" />
                  <span className="text-gray-900">{selectedCourse.title}</span>
                </button>
              ) : (
                "Your Active Courses"
              )}
            </h2>
            <p className="text-gray-500 mt-1">
              {selectedCourse
                ? "Manage topics for this course."
                : "Create and manage your class curriculum here."}
            </p>
          </div>

          {!selectedCourse && (
            <button
              onClick={() => setIsCreating(!isCreating)}
              className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-semibold shadow-sm transition-all"
            >
              <Plus className="w-5 h-5" />
              <span>{isCreating ? "Cancel" : "Create Course"}</span>
            </button>
          )}
        </div>

        {/* ==================== COURSES VIEW ==================== */}
        <AnimatePresence mode="wait">
          {!selectedCourse ? (
            <motion.div
              key="courses-view"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              {/* Create Course Form */}
              <AnimatePresence>
                {isCreating && (
                  <motion.form
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    onSubmit={handleSubmit}
                    className="bg-white p-6 rounded-2xl shadow-sm border border-blue-100 mb-8 overflow-hidden"
                  >
                    <h3 className="text-lg font-bold text-gray-800 mb-4">
                      Create New Curriculum
                    </h3>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Course Title
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.title}
                          onChange={(e) =>
                            setFormData({ ...formData, title: e.target.value })
                          }
                          className="w-full px-4 py-2 text-gray-900 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                          placeholder="e.g. Advanced Natural Language Processing"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Description
                        </label>
                        <textarea
                          required
                          rows={3}
                          value={formData.description}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              description: e.target.value,
                            })
                          }
                          className="w-full px-4 py-2 text-gray-900 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                          placeholder="Detail the course learning objectives..."
                        />
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          className="bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-2 rounded-lg font-semibold shadow-sm transition-colors"
                        >
                          Save Course
                        </button>
                      </div>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>

              {/* Course Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {courses.length === 0 ? (
                  <div className="col-span-full p-8 border-2 border-dashed border-gray-200 rounded-2xl text-center text-gray-500 font-medium">
                    You haven&apos;t created any courses yet.
                  </div>
                ) : (
                  courses.map((course) => (
                    <motion.div
                      whileHover={{ y: -4 }}
                      key={course._id}
                      className={`bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col group transition-all ${
                        deletingId === course._id
                          ? "opacity-50 pointer-events-none"
                          : ""
                      }`}
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 group-hover:scale-110 transition-transform shrink-0">
                          <Book className="w-6 h-6" />
                        </div>
                        <button
                          onClick={() => handleDeleteCourse(course._id)}
                          className="text-slate-300 hover:text-red-500 hover:bg-red-50 p-1.5 rounded-lg transition-colors"
                          title="Delete course"
                        >
                          {deletingId === course._id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      </div>

                      <h3 className="text-xl font-bold text-gray-900 mb-2">
                        {course.title}
                      </h3>
                      <div className="flex items-center gap-2 mb-3">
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
                      <p className="text-gray-500 text-sm line-clamp-3 mb-6 grow">
                        {course.description}
                      </p>

                      <div className="pt-4 border-t border-gray-100 space-y-3">
                        <div className="flex items-center justify-between">
                          <button
                            onClick={() => openTopicsPanel(course)}
                            className="flex items-center gap-2 text-sm font-bold text-blue-600 hover:text-blue-800 transition-colors group/btn"
                          >
                            <Tag className="w-4 h-4" />
                            Manage Topics
                            <ChevronRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                          </button>
                          <button
                            onClick={() =>
                              setAiQuizCourseId(
                                aiQuizCourseId === course._id
                                  ? null
                                  : course._id,
                              )
                            }
                            className="flex items-center gap-1.5 text-xs font-bold text-amber-600 hover:text-amber-700 bg-amber-50 hover:bg-amber-100 px-3 py-1.5 rounded-lg transition-colors"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            AI Quiz
                          </button>
                        </div>
                        <AnimatePresence>
                          {aiQuizCourseId === course._id && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              className="overflow-hidden"
                            >
                              <div className="bg-amber-50/60 border border-amber-100 rounded-xl p-3 space-y-2">
                                <input
                                  type="text"
                                  value={aiQuizTopic}
                                  onChange={(e) =>
                                    setAiQuizTopic(e.target.value)
                                  }
                                  placeholder="Topic to drill (e.g. Binary Trees)"
                                  className="w-full px-3 py-1.5 text-sm text-gray-900 bg-white border border-amber-200 rounded-lg focus:ring-2 focus:ring-amber-400 focus:outline-none"
                                />
                                <button
                                  onClick={() =>
                                    handleGenerateAIQuiz(course._id)
                                  }
                                  disabled={
                                    aiQuizGenerating || !aiQuizTopic.trim()
                                  }
                                  className="w-full flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 disabled:bg-amber-300 text-white text-xs font-bold py-2 rounded-lg transition-colors"
                                >
                                  {aiQuizGenerating ? (
                                    <>
                                      <Loader2 className="w-3 h-3 animate-spin" />{" "}
                                      Started creating quiz...
                                    </>
                                  ) : (
                                    <>
                                      <Sparkles className="w-3 h-3" /> Generate
                                      5-Question Quiz
                                    </>
                                  )}
                                </button>
                                {aiQuizStatus === "started" &&
                                  aiQuizGenerating && (
                                    <p className="text-xs text-amber-700 font-medium bg-amber-100 px-2 py-1 rounded">
                                      Started creating quiz...
                                    </p>
                                  )}
                                {aiQuizResult && (
                                  <p
                                    className={`text-xs font-medium px-2 py-1 rounded ${
                                      aiQuizStatus === "completed"
                                        ? "text-emerald-700 bg-emerald-50"
                                        : "text-red-700 bg-red-50"
                                    }`}
                                  >
                                    {aiQuizResult}
                                  </p>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </motion.div>
          ) : (
            /* ==================== TOPICS PANEL ==================== */
            <motion.div
              key="topics-view"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.2 }}
              className="grid grid-cols-1 lg:grid-cols-5 gap-8"
            >
              {/* Add Topic Form */}
              <div className="lg:col-span-2">
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sticky top-8">
                  <h3 className="text-lg font-bold text-gray-900 mb-1">
                    Add New Topic
                  </h3>
                  <p className="text-sm text-gray-500 mb-5">
                    Topics are the units of knowledge for this course.
                  </p>

                  <form onSubmit={handleAddTopic} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Topic Title <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={topicForm.title}
                        onChange={(e) =>
                          setTopicForm({ ...topicForm, title: e.target.value })
                        }
                        className="w-full px-4 py-2 text-gray-900 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        placeholder="e.g. Graph Traversal Algorithms"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Description{" "}
                        <span className="text-gray-400">(optional)</span>
                      </label>
                      <textarea
                        rows={3}
                        value={topicForm.description}
                        onChange={(e) =>
                          setTopicForm({
                            ...topicForm,
                            description: e.target.value,
                          })
                        }
                        className="w-full px-4 py-2 text-gray-900 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        placeholder="Brief overview of what students will learn..."
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={topicAdding}
                      className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-6 py-2.5 rounded-lg font-semibold shadow-sm transition-colors"
                    >
                      {topicAdding ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : topicSuccess ? (
                        <CheckCircle2 className="w-4 h-4 text-white" />
                      ) : (
                        <Plus className="w-4 h-4" />
                      )}
                      {topicAdding
                        ? "Adding..."
                        : topicSuccess
                          ? "Added!"
                          : "Add Topic"}
                    </button>
                  </form>
                </div>
              </div>

              {/* Topics List */}
              <div className="lg:col-span-3">
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                  <h3 className="text-lg font-bold text-gray-900 mb-1">
                    Course Topics
                  </h3>
                  <p className="text-sm text-gray-500 mb-5">
                    {topics.length} topic{topics.length !== 1 ? "s" : ""} in
                    this course
                  </p>

                  {topicsLoading ? (
                    <div className="flex items-center justify-center py-12 text-gray-400">
                      <Loader2 className="w-6 h-6 animate-spin mr-2" />
                      Loading topics...
                    </div>
                  ) : topics.length === 0 ? (
                    <div className="py-12 text-center border-2 border-dashed border-gray-100 rounded-xl">
                      <Tag className="w-8 h-8 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500 font-medium">
                        No topics yet.
                      </p>
                      <p className="text-sm text-gray-400 mt-1">
                        Add your first topic using the form on the left.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <AnimatePresence>
                        {topics.map((topic, idx) => (
                          <motion.div
                            key={topic._id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, x: -20, height: 0 }}
                            transition={{ delay: idx * 0.05 }}
                            className={`flex flex-col p-4 rounded-xl border border-gray-100 hover:border-blue-100 hover:bg-blue-50/30 transition-all group ${
                              topicDeleting === topic._id
                                ? "opacity-50 pointer-events-none"
                                : ""
                            }`}
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex items-start gap-3">
                                <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-500 shrink-0 mt-0.5">
                                  <Tag className="w-4 h-4" />
                                </div>
                                <div>
                                  <p className="font-semibold text-gray-900">
                                    {topic.title}
                                  </p>
                                  {topic.description && (
                                    <p className="text-sm text-gray-500 mt-0.5 line-clamp-2">
                                      {topic.description}
                                    </p>
                                  )}
                                  {topicQuizMessages[topic._id] && (
                                    <p
                                      className={`text-xs mt-1 ${
                                        topicQuizMessages[topic._id].type ===
                                        "completed"
                                          ? "text-emerald-700"
                                          : topicQuizMessages[topic._id]
                                                .type === "failed"
                                            ? "text-red-700"
                                            : "text-amber-700"
                                      }`}
                                    >
                                      {topicQuizMessages[topic._id].text}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  onClick={() =>
                                    handleGenerateTopicAIQuiz(topic)
                                  }
                                  disabled={topicQuizGeneratingId === topic._id}
                                  className="p-1.5 text-amber-500 hover:bg-amber-50 rounded-lg transition-colors"
                                  title="Generate AI Quiz for this topic"
                                >
                                  {topicQuizGeneratingId === topic._id ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                  ) : (
                                    <Sparkles className="w-4 h-4" />
                                  )}
                                </button>
                                <button
                                  onClick={() => handleDeleteTopic(topic._id)}
                                  className="text-gray-300 hover:text-red-500 hover:bg-red-50 p-1.5 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                                  title="Remove topic"
                                >
                                  {topicDeleting === topic._id ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                  ) : (
                                    <X className="w-4 h-4" />
                                  )}
                                </button>
                              </div>
                            </div>

                            {/* Materials section */}
                            <div className="mt-3 ml-11">
                              {topic.materials &&
                                topic.materials.length > 0 && (
                                  <div className="flex flex-wrap gap-2 mb-3">
                                    {topic.materials.map((m, mi) => (
                                      <a
                                        key={mi}
                                        href={m.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="flex items-center gap-1.5 text-xs font-medium bg-white border border-gray-200 text-blue-600 px-2 py-1 rounded-md hover:bg-blue-50 transition-colors"
                                      >
                                        <Link2 className="w-3 h-3" />
                                        {m.title}
                                      </a>
                                    ))}
                                  </div>
                                )}

                              {activeTopicId === topic._id ? (
                                <motion.form
                                  initial={{ opacity: 0, y: -10 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  onSubmit={(e) =>
                                    handleAddMaterial(e, topic._id)
                                  }
                                  className="bg-gray-50 p-4 rounded-lg border border-gray-200 space-y-3 mt-2"
                                >
                                  <div className="flex gap-4 mb-2">
                                    <button
                                      type="button"
                                      onClick={() => setUploadType("link")}
                                      className={`text-[10px] font-bold px-3 py-1 rounded-full transition-colors ${uploadType === "link" ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-500"}`}
                                    >
                                      Link
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setUploadType("file")}
                                      className={`text-[10px] font-bold px-3 py-1 rounded-full transition-colors ${uploadType === "file" ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-500"}`}
                                    >
                                      PDF File
                                    </button>
                                  </div>

                                  <div className="space-y-2">
                                    <input
                                      type="text"
                                      placeholder="Title (e.g. PDF Guide)"
                                      value={materialForm.title}
                                      onChange={(e) =>
                                        setMaterialForm({
                                          ...materialForm,
                                          title: e.target.value,
                                        })
                                      }
                                      className="w-full text-xs px-2 py-1.5 border rounded text-gray-900"
                                      required={uploadType === "link"}
                                    />
                                    {uploadType === "link" ? (
                                      <input
                                        type="url"
                                        placeholder="URL"
                                        value={materialForm.url}
                                        onChange={(e) =>
                                          setMaterialForm({
                                            ...materialForm,
                                            url: e.target.value,
                                          })
                                        }
                                        className="w-full text-xs px-2 py-1.5 border rounded text-gray-900"
                                        required
                                      />
                                    ) : (
                                      <input
                                        type="file"
                                        accept="application/pdf"
                                        onChange={(e) =>
                                          setSelectedFile(
                                            e.target.files?.[0] || null,
                                          )
                                        }
                                        className="w-full text-xs px-2 py-1.5 border rounded bg-white text-gray-900"
                                        required
                                      />
                                    )}
                                  </div>
                                  <div className="flex gap-2 pt-1 border-t border-gray-100">
                                    <button
                                      type="submit"
                                      disabled={materialAdding}
                                      className="flex-1 bg-blue-600 text-white text-[10px] font-bold py-1.5 rounded flex items-center justify-center gap-1"
                                    >
                                      {materialAdding ? (
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                      ) : (
                                        <Plus className="w-3 h-3" />
                                      )}
                                      {materialAdding
                                        ? "Processing..."
                                        : "Save Material"}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setActiveTopicId(null);
                                        setSelectedFile(null);
                                        setUploadType("link");
                                      }}
                                      className="px-3 bg-gray-200 text-gray-600 text-[10px] font-bold py-1.5 rounded"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </motion.form>
                              ) : (
                                <button
                                  onClick={() => setActiveTopicId(topic._id)}
                                  className="text-[10px] font-bold flex items-center gap-1 text-gray-400 hover:text-blue-500 transition-colors"
                                >
                                  <Plus className="w-3 h-3" /> Add Learning
                                  Material
                                </button>
                              )}
                            </div>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
