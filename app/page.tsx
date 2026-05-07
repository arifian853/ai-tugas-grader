"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import DashboardTab from "@/components/tabs/dashboard-tab";
import StudentsTab from "@/components/tabs/students-tab";
import GradesTab from "@/components/tabs/grades-tab";
import GraderTab from "@/components/tabs/grader-tab";
import GradeReportTab from "@/components/tabs/grade-report-tab";
import {
  LayoutDashboard,
  Users,
  TableProperties,
  Sparkles,
  FileText,
  Zap,
  Settings,
} from "lucide-react";
import { EngineSettingsDialog } from "@/components/engine-settings";

const TABS = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    id: "students",
    label: "Data Murid",
    icon: Users,
  },
  {
    id: "grades",
    label: "Nilai",
    icon: TableProperties,
  },
  {
    id: "grader",
    label: "AI Grader",
    icon: Sparkles,
  },
  {
    id: "grade-report",
    label: "Grade Report",
    icon: FileText,
  },
] as const;

type TabId = (typeof TABS)[number]["id"];

function TabContent({ tabId }: { tabId: TabId }) {
  switch (tabId) {
    case "dashboard":
      return <DashboardTab />;
    case "students":
      return <StudentsTab />;
    case "grades":
      return <GradesTab />;
    case "grader":
      return <GraderTab />;
    case "grade-report":
      return <GradeReportTab />;
  }
}

const TAB_TITLES: Record<TabId, string> = {
  dashboard: "Dashboard",
  students: "Data Murid",
  grades: "Nilai Keseluruhan",
  grader: "Deteksi Tugas & AI Grader",
  "grade-report": "Grade Report",
};

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabId>("dashboard");
  const [showSettings, setShowSettings] = useState(false);

  return (
    <div className="flex flex-col md:flex-row min-h-screen">
      {/* Sidebar */}
      <aside className="w-full md:w-60 shrink-0 border-b md:border-b-0 md:border-r border-border bg-background">
        <div className="p-5 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="size-8 bg-[#435A76] flex items-center justify-center">
              <Zap className="size-4 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-sm tracking-tight leading-none">
                AI GRADER
              </h1>
              <p className="text-[10px] font-mono text-muted-foreground tracking-widest uppercase">
                Pro Dashboard
              </p>
            </div>
          </div>
        </div>

        <nav className="p-2 flex md:flex-col gap-1 overflow-x-auto md:overflow-x-visible">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium transition-colors w-full text-left whitespace-nowrap ${
                  isActive
                    ? "text-foreground bg-muted"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="sidebar-indicator"
                    className="absolute left-0 top-0 bottom-0 w-[3px] bg-[#7089A8]"
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  />
                )}
                <tab.icon className="size-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="hidden md:block mt-auto p-4 border-t border-border">
          <p className="text-[10px] font-mono text-muted-foreground leading-relaxed">
            Powered by Groq + LLaMA 3.3
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        {/* Top Bar */}
        <header className="border-b border-border px-6 py-4 bg-background sticky top-0 z-20 flex items-center justify-between">
          <h2 className="text-lg font-bold tracking-tight">
            {TAB_TITLES[activeTab]}
          </h2>
          <button 
            onClick={() => setShowSettings(true)}
            className="flex items-center gap-2 px-3 py-1.5 text-xs font-mono font-medium tracking-widest uppercase border border-border bg-muted/30 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors brutalist-border"
          >
            <Settings className="size-3" />
            Engine Settings
          </button>
        </header>

        <EngineSettingsDialog open={showSettings} onOpenChange={setShowSettings} />

        {/* Content */}
        <div className="p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <TabContent tabId={activeTab} />
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
