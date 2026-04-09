"use client";

import React from 'react';
import TopNav from '@/components/layout/TopNav';
import { motion } from 'framer-motion';
import { BookOpen, Users, Activity, AlertCircle } from 'lucide-react';

const stats = [
  { label: 'Active Courses', value: '3', icon: BookOpen, color: 'bg-purple-500' },
  { label: 'Total Students', value: '142', icon: Users, color: 'bg-blue-500' },
  { label: 'Submissions Today', value: '48', icon: Activity, color: 'bg-emerald-500' },
  { label: 'Needs Review', value: '5', icon: AlertCircle, color: 'bg-amber-500' },
];

export default function TeacherDashboard() {
  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <TopNav title="Teacher Dashboard" />
      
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
                className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between group hover:shadow-md transition-all cursor-pointer"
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
          {/* Quick Actions & Recent Activity */}
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}
            className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-6"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-gray-900">Recent Automated Evaluations</h3>
              <button className="text-sm font-medium text-emerald-600 hover:text-emerald-700">View all</button>
            </div>
            
            <div className="space-y-0">
              {[
                { name: 'Sarah Jenkins', task: 'Binary Search Implementation', score: 95, time: '10 mins ago', status: 'Passed' },
                { name: 'Mike Ross', task: 'Binary Search Implementation', score: 40, time: '1 hr ago', status: 'Failed' },
                { name: 'Harvey Specter', task: 'Graph Traversal', score: 85, time: '2 hrs ago', status: 'Passed' }
              ].map((sub, idx) => (
                <div key={idx} className="flex items-center justify-between py-4 border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors px-2 rounded-lg">
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-600 text-sm">
                      {sub.name.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900">{sub.name}</p>
                      <p className="text-xs text-gray-500">{sub.task}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${
                      sub.status === 'Passed' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                    }`}>
                      Score: {sub.score}
                    </span>
                    <p className="text-xs text-gray-400 mt-1">{sub.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* AI Insights */}
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
            className="bg-gradient-to-b from-indigo-900 to-slate-900 rounded-2xl shadow-xl p-6 text-white"
          >
            <h3 className="text-lg font-bold mb-6 flex items-center">
              <span className="mr-2">✨</span> Analytics Agent Insights
            </h3>
            
            <div className="space-y-4">
              <div className="bg-white/10 backdrop-blur-sm p-4 rounded-xl border border-white/10">
                <span className="text-xs font-bold text-rose-300 uppercase tracking-wider">Alert</span>
                <p className="text-sm font-medium mt-1">
                  45% of students are struggling with <span className="font-bold underline cursor-pointer hover:text-blue-300">Dynamic Programming</span>. 
                </p>
                <button className="mt-3 w-full py-2 bg-white/20 hover:bg-white/30 text-xs font-bold text-white rounded-lg transition-colors">
                  Generate Remedial Quiz
                </button>
              </div>

              <div className="bg-white/10 backdrop-blur-sm p-4 rounded-xl border border-white/10">
                <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider">Success</span>
                <p className="text-sm font-medium mt-1">
                  The new interactive AI Planner increased completion rates by 15% this week.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
