"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  BookOpen,
  FileText,
  CheckSquare,
  BarChart,
  Settings,
  LogOut,
} from "lucide-react";
import { clearAuthUser } from "@/lib/auth";

const studentNavItems = [
  { name: "Dashboard", href: "/dashboard/student", icon: LayoutDashboard },
  { name: "My Courses", href: "/dashboard/student/courses", icon: BookOpen },
  {
    name: "Assignments",
    href: "/dashboard/student/assignments",
    icon: FileText,
  },
  { name: "Quizzes", href: "/dashboard/student/quizzes", icon: CheckSquare },
  { name: "Progress", href: "/dashboard/student/progress", icon: BarChart },
];

const teacherNavItems = [
  { name: "Dashboard", href: "/dashboard/teacher", icon: LayoutDashboard },
  {
    name: "Course Management",
    href: "/dashboard/teacher/courses",
    icon: BookOpen,
  },
  {
    name: "Assignments",
    href: "/dashboard/teacher/assignments",
    icon: FileText,
  },
  { name: "Analytics", href: "/dashboard/teacher/analytics", icon: BarChart },
];

export default function Sidebar({ role }: { role: "student" | "teacher" }) {
  const pathname = usePathname();
  const router = useRouter();
  const navItems = role === "student" ? studentNavItems : teacherNavItems;

  const handleLogout = () => {
    clearAuthUser();
    router.replace("/login");
  };

  return (
    <motion.aside
      initial={{ x: -280 }}
      animate={{ x: 0 }}
      className="flex flex-col w-72 h-screen px-6 py-8 overflow-y-auto bg-slate-950 border-r border-slate-800"
    >
      <div className="flex items-center justify-center mb-10">
        <div className="w-12 h-12 bg-gradient-to-tr from-blue-600 to-cyan-400 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30 mr-3">
          <span className="text-white font-bold text-2xl">A</span>
        </div>
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">
            Smart Class
          </h2>
          <p className="text-xs text-blue-400 font-medium">Agentic Platform</p>
        </div>
      </div>

      <div className="flex flex-col justify-between flex-1 mt-6">
        <nav className="space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

            return (
              <Link key={item.name} href={item.href}>
                <motion.div
                  whileHover={{
                    x: 4,
                    backgroundColor: "rgba(59, 130, 246, 0.1)",
                  }}
                  whileTap={{ scale: 0.98 }}
                  className={`flex items-center px-4 py-3 rounded-xl transition-colors ${
                    isActive
                      ? "bg-blue-600/10 text-blue-400 border border-blue-500/20 shadow-inner"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 ${isActive ? "text-blue-400" : "text-slate-500"}`}
                  />
                  <span className="mx-4 font-medium">{item.name}</span>
                </motion.div>
              </Link>
            );
          })}
        </nav>

        <div className="mt-8 space-y-2">
          <Link href="/settings">
            <div className="flex items-center px-4 py-3 text-slate-400 rounded-xl hover:bg-slate-900 transition-colors cursor-pointer">
              <Settings className="w-5 h-5" />
              <span className="mx-4 font-medium">Settings</span>
            </div>
          </Link>
          <button type="button" onClick={handleLogout} className="w-full">
            <div className="flex items-center px-4 py-3 text-red-500 rounded-xl hover:bg-red-500/10 transition-colors cursor-pointer">
              <LogOut className="w-5 h-5" />
              <span className="mx-4 font-medium">Log out</span>
            </div>
          </button>
        </div>
      </div>
    </motion.aside>
  );
}
