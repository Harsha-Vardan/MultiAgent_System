"use client";

import React from 'react';
import TopNav from '@/components/layout/TopNav';
import { motion } from 'framer-motion';
import { BookOpen, Code, Trophy, Clock } from 'lucide-react';

const stats = [
  { label: 'Courses Enrolled', value: '4', icon: BookOpen, color: 'bg-blue-500' },
  { label: 'Coding Tasks', value: '12', icon: Code, color: 'bg-indigo-500' },
  { label: 'Knowledge Score', value: '850', icon: Trophy, color: 'bg-yellow-500' },
  { label: 'Pending Quizzes', value: '2', icon: Clock, color: 'bg-rose-500' },
];

export default function StudentDashboard() {
  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <TopNav title="Student Dashboard" />
      
      <main className="flex-1 p-8">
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
                  <p className="text-sm font-medium text-gray-500 mb-1">{stat.label}</p>
                  <h3 className="text-3xl font-bold text-gray-900">{stat.value}</h3>
                </div>
                <div className={`p-4 rounded-xl ${stat.color} bg-opacity-10 text-white shrink-0 group-hover:scale-110 transition-transform`}>
                  <Icon className={`w-6 h-6 ${stat.color.replace('bg-', 'text-')}`} />
                </div>
              </motion.div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Active Courses */}
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}
            className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-6"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-gray-900">Active Learning Paths</h3>
              <button className="text-sm font-medium text-blue-600 hover:text-blue-700">View all</button>
            </div>
            
            <div className="space-y-4">
              {[
                { title: 'Advanced Algorithms', progress: 75, color: 'bg-blue-600' },
                { title: 'Machine Learning 101', progress: 40, color: 'bg-indigo-600' },
                { title: 'Data Structures', progress: 90, color: 'bg-emerald-500' }
              ].map((course) => (
                <div key={course.title} className="p-4 rounded-xl border border-gray-50 hover:bg-gray-50/50 transition-colors">
                  <div className="flex justify-between mb-2">
                    <span className="font-semibold text-gray-800">{course.title}</span>
                    <span className="text-sm font-bold text-gray-600">{course.progress}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2.5">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${course.progress}%` }}
                      transition={{ duration: 1, ease: 'easeOut' }}
                      className={`${course.color} h-2.5 rounded-full`}
                    ></motion.div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Up Next */}
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
            className="bg-gradient-to-b from-blue-900 to-slate-900 rounded-2xl shadow-xl p-6 text-white"
          >
            <h3 className="text-lg font-bold mb-6">Agent Recommendations</h3>
            
            <div className="space-y-4">
              <div className="bg-white/10 backdrop-blur-sm p-4 rounded-xl border border-white/10 border-l-4 border-l-blue-400">
                <span className="text-xs font-bold text-blue-300 uppercase tracking-wider">Up Next</span>
                <p className="font-semibold mt-1">Graph Traversal Quiz</p>
                <div className="flex justify-between items-center mt-3">
                  <span className="text-xs text-gray-300">Due today</span>
                  <button className="px-3 py-1 bg-white text-blue-900 text-xs font-bold rounded-lg hover:bg-blue-50 transition-colors">Start</button>
                </div>
              </div>

              <div className="bg-white/10 backdrop-blur-sm p-4 rounded-xl border border-white/10 border-l-4 border-l-amber-400">
                <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">Practice</span>
                <p className="font-semibold mt-1">Review Binary Trees</p>
                <p className="text-xs text-gray-300 mt-1">Based on recent quiz score</p>
              </div>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
