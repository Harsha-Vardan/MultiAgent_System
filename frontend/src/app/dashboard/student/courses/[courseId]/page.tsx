"use client";

import React, { useEffect, useState } from "react";
import TopNav from "@/components/layout/TopNav";
import { motion } from "framer-motion";
import { FileText, CheckCircle, ChevronRight } from "lucide-react";
import { api } from "@/lib/api";
import { useParams } from "next/navigation";
import AIPlanner from "@/components/AI/AIPlanner";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000";

function resolveMaterialUrl(url: string): string {
  if (!url) return "#";
  const trimmed = url.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  if (trimmed.startsWith("/")) {
    return `${API_BASE_URL}${trimmed}`;
  }
  if (trimmed.startsWith("uploads/")) {
    return `${API_BASE_URL}/${trimmed}`;
  }
  return trimmed;
}

export default function CourseMaterials() {
  const params = useParams();
  const [course, setCourse] = useState<any>(null);
  const [topics, setTopics] = useState<any[]>([]);

  useEffect(() => {
    if (params.courseId) {
      fetchCourseData(params.courseId as string);
    }
  }, [params.courseId]);

  const fetchCourseData = async (id: string) => {
    try {
      const cRes = await api.get(`/courses/${id}`);
      setCourse(cRes.data);
      const tRes = await api.get(`/courses/${id}/topics`);
      setTopics(tRes.data);
    } catch (e) {
      console.error("Error fetching course data", e);
    }
  };

  if (!course)
    return (
      <div className="p-8 text-center text-gray-500">
        Loading course material...
      </div>
    );

  return (
    <div className="flex flex-col h-full overflow-y-auto bg-gray-50 border-gray-100">
      <TopNav title={course.title} />
      <main className="flex-1 p-8 max-w-5xl mx-auto w-full">
        <div className="bg-gradient-to-r from-blue-700 to-indigo-800 rounded-3xl p-8 text-white shadow-xl mb-8">
          <h1 className="text-3xl font-bold mb-2">{course.title}</h1>
          <p className="text-blue-100 max-w-2xl">{course.description}</p>
        </div>

        <h2 className="text-xl font-bold text-gray-900 mb-6">
          Course Modules & Materials
        </h2>

        <div className="space-y-4 mb-12">
          {topics.length === 0 ? (
            <div className="p-8 border-2 border-dashed border-gray-200 rounded-2xl text-center text-gray-500 font-medium bg-white">
              No topics have been added to this course yet.
            </div>
          ) : (
            topics.map((topic, i) => (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
                key={topic._id}
                className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 group hover:border-blue-300 transition-colors cursor-pointer"
              >
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-bold text-gray-900 flex items-center">
                    <span className="bg-blue-100 text-blue-700 w-8 h-8 rounded-full flex items-center justify-center text-sm mr-3">
                      {i + 1}
                    </span>
                    {topic.title}
                  </h3>
                  <ChevronRight className="text-gray-300 group-hover:text-blue-500 transition-colors" />
                </div>
                <p className="text-gray-500 text-sm mb-6 pl-11">
                  {topic.description || "No description provided."}
                </p>

                {topic.materials && topic.materials.length > 0 && (
                  <div className="pl-11 pr-4 py-3 bg-gray-50 rounded-xl mb-6">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                      Learning Resources
                    </p>
                    <div className="flex flex-wrap gap-3">
                      {topic.materials.map((m: any, mi: number) => (
                        <a
                          key={mi}
                          href={resolveMaterialUrl(m.url)}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center text-sm font-semibold text-blue-600 hover:text-blue-800 bg-white border border-gray-100 px-3 py-1.5 rounded-lg shadow-sm hover:shadow transition-all"
                        >
                          <FileText className="w-4 h-4 mr-2" /> {m.title}
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pl-11 flex space-x-4">
                  <button
                    onClick={() =>
                      (window.location.href = "/dashboard/student/quizzes")
                    }
                    className="flex items-center text-sm font-semibold text-emerald-600 hover:text-emerald-700 px-3 py-1.5 rounded-lg hover:bg-emerald-50 transition-colors"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" /> Practice Topic Quiz
                  </button>
                </div>
              </motion.div>
            ))
          )}
        </div>

        {/* AI Planner Section */}
        <AIPlanner
          courseId={params.courseId as string}
          courseTitle={course.title}
        />
      </main>
    </div>
  );
}
