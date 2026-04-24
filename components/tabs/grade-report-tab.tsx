"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { api, type GradeRecord, type GradeRecordTask, type Student } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  FolderSearch,
  ChevronDown,
  ChevronUp,
  CheckCircle,
  XCircle,
  AlertCircle,
  FileText,
  Users,
} from "lucide-react";

// --- Criteria Score Bar ---
function CriteriaBar({
  label,
  score,
  max,
  detail,
}: {
  label: string;
  score: number;
  max: number;
  detail: string;
}) {
  const pct = max > 0 ? (score / max) * 100 : 0;
  const color =
    pct >= 80
      ? "bg-green-500"
      : pct >= 60
        ? "bg-yellow-500"
        : pct >= 40
          ? "bg-orange-500"
          : "bg-red-500";

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="font-mono uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        <span className="font-bold">
          {score}/{max}
        </span>
      </div>
      <div className="h-2 w-full bg-muted brutalist-border overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className={`h-full ${color}`}
        />
      </div>
      {detail && (
        <p className="text-xs text-muted-foreground leading-relaxed">{detail}</p>
      )}
    </div>
  );
}

// --- Result Card for a graded student ---
function StudentResultCard({
  studentName,
  taskData,
  index,
}: {
  studentName: string;
  taskData: GradeRecordTask;
  index: number;
}) {
  const [showRaw, setShowRaw] = useState(false);
  const criteria = taskData.criteria || {};
  const criteriaEntries = Object.entries(criteria);

  const scoreColor =
    taskData.score >= 80
      ? "text-green-600"
      : taskData.score >= 60
        ? "text-yellow-600"
        : taskData.score >= 40
          ? "text-orange-600"
          : "text-red-600";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.03 }}
      className="brutalist-border bg-card overflow-hidden"
    >
      {/* Compact Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-muted/40">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center size-7 bg-[#435A76] text-white text-xs font-mono font-bold rounded-sm">
            {index + 1}
          </div>
          <div>
            <p className="font-medium text-sm">{studentName}</p>
            {taskData.github_url && (
              <a
                href={taskData.github_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] font-mono text-[#7089A8] hover:text-[#435A76] transition-colors truncate max-w-[250px] inline-block"
              >
                {taskData.github_url.replace("https://github.com/", "")}
              </a>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Badge
            variant="outline"
            className="bg-green-50 text-green-700 border-green-300 gap-1 text-xs"
          >
            <CheckCircle className="size-3" />
            Sudah Digrade
          </Badge>
          <div className="text-right">
            <p className={`text-2xl font-bold ${scoreColor}`}>{taskData.score}</p>
            <p className="text-[10px] font-mono text-muted-foreground">/100</p>
          </div>
        </div>
      </div>

      {/* Details body */}
      <div className="px-4 py-3 space-y-3">
        {/* Criteria Breakdown */}
        {criteriaEntries.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 brutalist-border p-3 bg-background">
            {criteriaEntries.map(([key, val]) => (
              <CriteriaBar
                key={key}
                label={key.replace(/_/g, " ")}
                score={val.score}
                max={val.max}
                detail={val.detail}
              />
            ))}
          </div>
        )}

        {/* Feedback */}
        <div className="brutalist-border p-3 bg-background">
          <p className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground mb-1.5">
            Feedback
          </p>
          <p className="text-sm leading-relaxed">{taskData.feedback}</p>
        </div>

        {/* Files */}
        {taskData.files_analyzed && taskData.files_analyzed.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-mono text-muted-foreground">Files:</span>
            {taskData.files_analyzed.map((f) => (
              <Badge key={f} variant="secondary" className="font-mono text-xs">
                {f}
              </Badge>
            ))}
          </div>
        )}

        {/* Raw AI Response Toggle */}
        {taskData.raw_ai_response && (
          <div>
            <button
              onClick={() => setShowRaw(!showRaw)}
              className="flex items-center gap-1 text-xs font-mono text-muted-foreground hover:text-foreground transition-colors"
            >
              {showRaw ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
              {showRaw ? "Sembunyikan" : "Lihat"} Raw AI Response
            </button>
            <AnimatePresence>
              {showRaw && (
                <motion.pre
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-2 brutalist-border p-3 bg-muted text-xs font-mono whitespace-pre-wrap overflow-auto max-h-60"
                >
                  {taskData.raw_ai_response}
                </motion.pre>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </motion.div>
  );
}

// --- Card for ungraded / no submission student ---
function UngradedStudentCard({
  studentName,
  hasSubmission,
  index,
}: {
  studentName: string;
  hasSubmission: boolean;
  index: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.03 }}
      className="brutalist-border bg-card overflow-hidden"
    >
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center size-7 bg-muted text-muted-foreground text-xs font-mono font-bold rounded-sm">
            {index + 1}
          </div>
          <p className="font-medium text-sm">{studentName}</p>
        </div>
        <Badge
          variant="outline"
          className={`gap-1 text-xs ${
            hasSubmission
              ? "bg-yellow-50 text-yellow-700 border-yellow-400"
              : "bg-red-50 text-red-600 border-red-300"
          }`}
        >
          {hasSubmission ? (
            <>
              <AlertCircle className="size-3" />
              Belum Di-grade
            </>
          ) : (
            <>
              <XCircle className="size-3" />
              Tidak Mengerjakan Tugas
            </>
          )}
        </Badge>
      </div>
    </motion.div>
  );
}

// === MAIN COMPONENT ===
export default function GradeReportTab() {
  const [tasks, setTasks] = useState<string[]>([]);
  const [selectedTask, setSelectedTask] = useState<string>("");
  const [grades, setGrades] = useState<GradeRecord[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [loadingData, setLoadingData] = useState(false);

  // Fetch tasks on mount
  useEffect(() => {
    api
      .getAvailableTasks()
      .then(setTasks)
      .catch(() => setTasks([]))
      .finally(() => setLoadingTasks(false));
  }, []);

  // When task selected, fetch grades + students
  useEffect(() => {
    if (!selectedTask) return;
    let cancelled = false;

    const fetchData = async () => {
      setGrades([]);
      setStudents([]);
      setLoadingData(true);
      try {
        const [studentsData, gradesData] = await Promise.all([
          api.getStudents(),
          api.getGrades(),
        ]);
        if (cancelled) return;
        // Sort grades to match students list (CSV/Airtable order)
        const orderMap = new Map<string, number>();
        studentsData.forEach((s, idx) => orderMap.set(s.nama, idx));
        const sorted = [...gradesData].sort((a, b) => {
          const idxA = orderMap.get(a.nama) ?? Number.MAX_SAFE_INTEGER;
          const idxB = orderMap.get(b.nama) ?? Number.MAX_SAFE_INTEGER;
          return idxA - idxB;
        });
        setGrades(sorted);
        setStudents(studentsData);
      } catch {
        if (!cancelled) {
          setGrades([]);
          setStudents([]);
        }
      } finally {
        if (!cancelled) setLoadingData(false);
      }
    };

    fetchData();

    return () => {
      cancelled = true;
    };
  }, [selectedTask]);

  // Build report data for the selected task
  const reportEntries = students.map((s) => {
    const gradeRecord = grades.find((g) => g.nama === s.nama);
    const taskData = gradeRecord?.tasks?.[selectedTask];
    return {
      name: s.nama,
      taskData: taskData || null,
      // Has grade result if taskData exists and has score
      isGraded: !!(taskData && taskData.score !== undefined),
      // Has submission: if grade record exists (student is in system) but not necessarily graded
      // We consider "has submission" if there's any task data at all (even score 0 counts)
      hasSubmission: !!taskData,
    };
  });

  const gradedCount = reportEntries.filter((e) => e.isGraded).length;
  const ungradedCount = reportEntries.filter((e) => !e.isGraded && e.hasSubmission).length;
  const noSubmissionCount = reportEntries.filter((e) => !e.isGraded && !e.hasSubmission).length;
  const avgScore =
    gradedCount > 0
      ? Math.round(
          reportEntries
            .filter((e) => e.isGraded)
            .reduce((sum, e) => sum + (e.taskData?.score || 0), 0) / gradedCount
        )
      : 0;

  return (
    <div className="space-y-6">
      {/* Task Selector */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="brutalist-border bg-card p-5"
      >
        <div className="flex items-center gap-2 mb-3">
          <FolderSearch className="size-4 text-muted-foreground" />
          <span className="text-sm font-mono uppercase tracking-widest text-muted-foreground">
            Pilih Tugas
          </span>
        </div>

        {loadingTasks ? (
          <Skeleton className="h-10 w-64" />
        ) : tasks.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Tidak ada folder tugas ditemukan di server.
          </p>
        ) : (
          <Select value={selectedTask} onValueChange={setSelectedTask}>
            <SelectTrigger className="w-64 brutalist-border font-mono">
              <SelectValue placeholder="Pilih tugas..." />
            </SelectTrigger>
            <SelectContent>
              {tasks.map((task) => (
                <SelectItem key={task} value={task} className="font-mono">
                  {task}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </motion.div>

      {/* Stats Summary */}
      <AnimatePresence>
        {selectedTask && !loadingData && students.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-3"
          >
            <div className="brutalist-border bg-card p-4 text-center">
              <p className="text-2xl font-bold">{students.length}</p>
              <p className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground mt-1">
                Total Murid
              </p>
            </div>
            <div className="brutalist-border bg-green-50 p-4 text-center">
              <p className="text-2xl font-bold text-green-700">{gradedCount}</p>
              <p className="text-[10px] font-mono uppercase tracking-widest text-green-600 mt-1">
                Sudah Digrade
              </p>
            </div>
            <div className="brutalist-border bg-yellow-50 p-4 text-center">
              <p className="text-2xl font-bold text-yellow-700">{ungradedCount + noSubmissionCount}</p>
              <p className="text-[10px] font-mono uppercase tracking-widest text-yellow-600 mt-1">
                Belum Digrade
              </p>
            </div>
            <div className="brutalist-border bg-[#435A76]/5 p-4 text-center">
              <p className="text-2xl font-bold text-[#435A76]">{avgScore}</p>
              <p className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground mt-1">
                Rata-rata Skor
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Report Content */}
      <AnimatePresence mode="wait">
        {selectedTask && (
          <motion.div
            key={selectedTask}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            {loadingData ? (
              <div className="space-y-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-20 w-full" />
                ))}
              </div>
            ) : reportEntries.length === 0 ? (
              <div className="brutalist-border p-10 text-center bg-card">
                <Users className="size-8 mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground text-sm">
                  Belum ada data murid. Upload murid di tab &quot;Data Murid&quot; terlebih dahulu.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Section Header */}
                <div className="flex items-center gap-2">
                  <FileText className="size-4 text-muted-foreground" />
                  <h3 className="text-sm font-mono uppercase tracking-widest text-muted-foreground">
                    Laporan Penilaian — {selectedTask} — {reportEntries.length} Murid
                  </h3>
                </div>

                {/* Student Cards */}
                {reportEntries.map((entry, idx) =>
                  entry.isGraded && entry.taskData ? (
                    <StudentResultCard
                      key={entry.name}
                      studentName={entry.name}
                      taskData={entry.taskData}
                      index={idx}
                    />
                  ) : (
                    <UngradedStudentCard
                      key={entry.name}
                      studentName={entry.name}
                      hasSubmission={entry.hasSubmission}
                      index={idx}
                    />
                  )
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
