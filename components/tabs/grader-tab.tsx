"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { api, type StudentStatus, type GradeResult, type BatchGradeResult } from "@/lib/api";
import { Button } from "@/components/ui/button";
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  FolderSearch,
  Eye,
  Sparkles,
  ExternalLink,
  CheckCircle,
  XCircle,
  AlertCircle,
  Users,
  ChevronDown,
  ChevronUp,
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

// --- Verbose Result Card ---
function VerboseResultCard({
  result,
  studentName,
  taskId,
}: {
  result: GradeResult["result"];
  studentName: string;
  taskId: string;
}) {
  const [showRaw, setShowRaw] = useState(false);
  const criteria = result.criteria || {};
  const criteriaEntries = Object.entries(criteria);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      className="brutalist-border-2 border-[#7089A8] p-5 bg-card space-y-4"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Hasil Grading AI
          </p>
          <p className="font-bold text-lg mt-1">
            {studentName} — {taskId}
          </p>
        </div>
        <div className="text-right">
          <p className="text-4xl font-bold text-[#435A76]">{result.score}</p>
          <p className="text-xs font-mono text-muted-foreground">/100</p>
        </div>
      </div>

      {/* Criteria Breakdown */}
      {criteriaEntries.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 brutalist-border p-4 bg-background">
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
      <div className="brutalist-border p-4 bg-background">
        <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-2">
          Feedback
        </p>
        <p className="text-sm leading-relaxed">{result.feedback}</p>
      </div>

      {/* Files */}
      {result.files_analyzed && result.files_analyzed.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-mono text-muted-foreground">Files:</span>
          {result.files_analyzed.map((f) => (
            <Badge key={f} variant="secondary" className="font-mono text-xs">
              {f}
            </Badge>
          ))}
        </div>
      )}

      {/* Raw AI Response Toggle */}
      {result.raw_ai_response && (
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
                {result.raw_ai_response}
              </motion.pre>
            )}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
}

// === MAIN COMPONENT ===
export default function GraderTab() {
  const [tasks, setTasks] = useState<string[]>([]);
  const [selectedTask, setSelectedTask] = useState<string>("");
  const [submissions, setSubmissions] = useState<StudentStatus[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [loadingSubs, setLoadingSubs] = useState(false);

  // Checkboxes for batch grading
  const [checkedStudents, setCheckedStudents] = useState<Set<string>>(new Set());

  // HTML Preview modal
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [previewName, setPreviewName] = useState("");

  // Single grading state
  const [gradingStudent, setGradingStudent] = useState<string | null>(null);
  const [gradeResults, setGradeResults] = useState<
    Map<string, GradeResult["result"]>
  >(new Map());
  const [gradeErrors, setGradeErrors] = useState<Map<string, string>>(new Map());

  // Batch grading
  const [batchGrading, setBatchGrading] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{
    current: number;
    total: number;
    name: string;
  } | null>(null);

  // Live Terminal Logs
  const [liveLogs, setLiveLogs] = useState<string[]>([]);
  const terminalRef = useRef<HTMLDivElement>(null);

  // Auto-scroll terminal
  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [liveLogs]);

  // Fetch available tasks on mount
  useEffect(() => {
    api
      .getAvailableTasks()
      .then(setTasks)
      .catch(() => setTasks([]))
      .finally(() => setLoadingTasks(false));
  }, []);

  // When task selected, fetch submission status
  useEffect(() => {
    if (!selectedTask) return;
    setLoadingSubs(true);
    setSubmissions([]);
    setGradeResults(new Map());
    setGradeErrors(new Map());
    setCheckedStudents(new Set());
    api
      .checkSubmissionStatus(selectedTask)
      .then((subs) => {
        setSubmissions(subs);

        // Pre-populate already graded students
        const initialResults = new Map();
        subs.forEach(sub => {
          if (sub.grade_result) {
            initialResults.set(sub.student_name_csv, sub.grade_result);
          }
        });
        setGradeResults(initialResults);
      })
      .catch(() => setSubmissions([]))
      .finally(() => setLoadingSubs(false));
  }, [selectedTask]);

  // Toggle checkbox
  const toggleCheck = (name: string) => {
    setCheckedStudents((prev) => {
      const next = new Set(prev);
      if (next.has(name)) {
        next.delete(name);
      } else {
        if (next.size >= 5) return prev; // max 5
        next.add(name);
      }
      return next;
    });
  };

  // Select all eligible (max 5)
  const selectAllEligible = () => {
    const eligible = submissions
      .filter((s) => s.is_submitted)
      .map((s) => s.student_name_csv)
      .slice(0, 5);
    setCheckedStudents(new Set(eligible));
  };

  // Clear selection
  const clearSelection = () => setCheckedStudents(new Set());

  // Single grade
  const handleGrade = async (studentName: string) => {
    setGradingStudent(studentName);
    setLiveLogs([`Menyiapkan koneksi ke server untuk ${studentName}...`]);
    try {
      await api.gradeStudentStream(
        selectedTask,
        studentName,
        (msg) => setLiveLogs((prev) => [...prev, msg]),
        (result) => {
          setGradeResults((prev) => new Map(prev).set(studentName, result));
          setGradeErrors((prev) => {
            const next = new Map(prev);
            next.delete(studentName);
            return next;
          });
        },
        (err) => {
          throw new Error(err);
        }
      );
    } catch (e) {
      setGradeErrors((prev) =>
        new Map(prev).set(studentName, (e as Error).message)
      );
    } finally {
      setGradingStudent(null);
    }
  };

  // Batch grade — sequential, one by one, with live UI updates
  const handleBatchGrade = async () => {
    if (checkedStudents.size === 0) return;
    setBatchGrading(true);
    setLiveLogs([]);
    const students = Array.from(checkedStudents);
    const total = students.length;

    for (let i = 0; i < students.length; i++) {
      const name = students[i];
      setBatchProgress({ current: i + 1, total, name });
      setGradingStudent(name);
      setLiveLogs([`Menyiapkan koneksi ke server untuk ${name}...`]);

      try {
        await api.gradeStudentStream(
          selectedTask,
          name,
          (msg) => setLiveLogs((prev) => [...prev, msg]),
          (result) => {
            setGradeResults((prev) => new Map(prev).set(name, result));
            setGradeErrors((prev) => {
              const next = new Map(prev);
              next.delete(name);
              return next;
            });
          },
          (err) => {
            throw new Error(err);
          }
        );
      } catch (e) {
        setGradeErrors((prev) =>
          new Map(prev).set(name, (e as Error).message)
        );
      }
      setGradingStudent(null);
    }

    setBatchGrading(false);
    setBatchProgress(null);
  };

  const eligibleCount = submissions.filter((s) => s.is_submitted).length;

  return (
    <div className="space-y-6">
      {/* Step A: Select Task */}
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

      {/* Batch Controls */}
      <AnimatePresence>
        {selectedTask && !loadingSubs && submissions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="brutalist-border bg-card p-4 flex flex-wrap items-center gap-3"
          >
            <Users className="size-4 text-muted-foreground" />
            <span className="text-sm font-mono text-muted-foreground">
              BATCH GRADE:
            </span>
            <Badge
              variant="outline"
              className={`font-mono ${checkedStudents.size > 0 ? "bg-[#7089A8]/10 text-[#435A76] border-[#7089A8]" : ""}`}
            >
              {checkedStudents.size}/5 dipilih
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={selectAllEligible}
              className="brutalist-border font-mono text-xs"
            >
              Pilih 5 Pertama
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={clearSelection}
              className="brutalist-border font-mono text-xs"
            >
              Bersihkan
            </Button>
            <Button
              size="sm"
              onClick={handleBatchGrade}
              disabled={checkedStudents.size === 0 || batchGrading}
              className="font-mono text-xs gap-1 bg-[#435A76] hover:bg-[#7089A8] text-white ml-auto"
            >
              {batchGrading && batchProgress ? (
                <span className="animate-harsh-blink">GRADING [{batchProgress.current}/{batchProgress.total}] {batchProgress.name}...</span>
              ) : (
                <>
                  <Sparkles className="size-3" />
                  Grade {checkedStudents.size} Murid
                </>
              )}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Live Terminal Logs */}
      <AnimatePresence>
        {liveLogs.length > 0 && (gradingStudent !== null) && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="brutalist-border bg-black text-green-400 p-4 font-mono text-xs overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-green-800 pb-2 mb-2">
              <span className="uppercase tracking-widest text-green-600">Terminal Output // Grading: {gradingStudent}</span>
              <span className="animate-harsh-blink inline-block w-2 h-4 bg-green-500"></span>
            </div>
            <div
              ref={terminalRef}
              className="max-h-48 overflow-y-auto space-y-1 pr-2 scrollbar-hide"
            >
              {liveLogs.map((log, idx) => (
                <div key={idx} className="whitespace-pre-wrap">{`> ${log}`}</div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Step B: Submission Status Table */}
      <AnimatePresence mode="wait">
        {selectedTask && (
          <motion.div
            key={selectedTask}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            {loadingSubs ? (
              <div className="space-y-2">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (
              <div className="brutalist-border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted hover:bg-muted">
                      <TableHead className="font-mono text-xs uppercase tracking-widest w-10">
                        <input
                          type="checkbox"
                          className="accent-[#7089A8]"
                          checked={
                            checkedStudents.size > 0 &&
                            checkedStudents.size ===
                            Math.min(eligibleCount, 5)
                          }
                          onChange={(e) => {
                            if (e.target.checked) selectAllEligible();
                            else clearSelection();
                          }}
                        />
                      </TableHead>
                      <TableHead className="font-mono text-xs uppercase tracking-widest">
                        Nama Murid
                      </TableHead>
                      <TableHead className="font-mono text-xs uppercase tracking-widest">
                        GitHub
                      </TableHead>
                      <TableHead className="font-mono text-xs uppercase tracking-widest text-center">
                        HTML
                      </TableHead>
                      <TableHead className="font-mono text-xs uppercase tracking-widest text-right">
                        Aksi
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {submissions.map((sub) => {
                      const isChecked = checkedStudents.has(sub.student_name_csv);
                      const hasResult = gradeResults.has(sub.student_name_csv);
                      return (
                        <TableRow
                          key={sub.student_name_csv}
                          className={`hover:bg-muted/50 transition-colors ${isChecked ? "bg-[#7089A8]/5" : ""} ${hasResult ? "bg-green-50" : ""}`}
                        >
                          <TableCell>
                            {sub.is_submitted && (
                              <input
                                type="checkbox"
                                className="accent-[#7089A8]"
                                checked={isChecked}
                                disabled={!isChecked && checkedStudents.size >= 5}
                                onChange={() => toggleCheck(sub.student_name_csv)}
                              />
                            )}
                          </TableCell>
                          <TableCell className="font-medium">
                            {sub.student_name_csv}
                            {gradingStudent === sub.student_name_csv && (
                              <Badge className="ml-2 bg-yellow-100 text-yellow-800 border-yellow-400 text-xs animate-pulse">
                                ⚡ Grading...
                              </Badge>
                            )}
                            {hasResult && gradingStudent !== sub.student_name_csv && (
                              <Badge className="ml-2 bg-green-100 text-green-800 border-green-300 text-xs">
                                ✓ {gradeResults.get(sub.student_name_csv)?.score}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            {sub.github_url ? (
                              <a
                                href={sub.github_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-sm text-[#7089A8] hover:text-[#435A76] transition-colors"
                              >
                                <ExternalLink className="size-3" />
                                <span className="font-mono text-xs truncate max-w-[200px] inline-block">
                                  {sub.github_url.replace("https://github.com/", "")}
                                </span>
                              </a>
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-center">
                            {sub.has_html ? (
                              <Badge
                                variant="outline"
                                className="bg-green-50 text-green-700 border-green-300 gap-1"
                              >
                                <CheckCircle className="size-3" />
                                Ada
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="bg-red-50 text-red-600 border-red-300 gap-1"
                              >
                                <XCircle className="size-3" />
                                Tidak
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center gap-2 justify-end">
                              {sub.has_html && sub.html_content && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setPreviewName(sub.student_name_csv);
                                    setPreviewHtml(sub.html_content);
                                  }}
                                  className="brutalist-border font-mono text-xs gap-1"
                                >
                                  <Eye className="size-3" />
                                  View
                                </Button>
                              )}
                              {sub.is_submitted && (
                                <Button
                                  size="sm"
                                  onClick={() => handleGrade(sub.student_name_csv)}
                                  disabled={gradingStudent === sub.student_name_csv || batchGrading}
                                  className="font-mono text-xs gap-1 bg-[#435A76] hover:bg-[#7089A8] text-white"
                                >
                                  {gradingStudent === sub.student_name_csv ? (
                                    <span className="animate-harsh-blink">
                                      ANALYZING...
                                    </span>
                                  ) : (
                                    <>
                                      <Sparkles className="size-3" />
                                      Grade AI
                                    </>
                                  )}
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Grade Results (verbose) */}
      <AnimatePresence>
        {Array.from(gradeResults.entries()).map(([name, result]) => (
          <VerboseResultCard
            key={name}
            result={result}
            studentName={name}
            taskId={selectedTask}
          />
        ))}
      </AnimatePresence>

      {/* Grade Errors */}
      <AnimatePresence>
        {Array.from(gradeErrors.entries()).map(([name, error]) => (
          <motion.div
            key={`err-${name}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="brutalist-border-2 border-red-500 p-4 bg-red-50 flex items-center gap-3"
          >
            <AlertCircle className="size-5 text-red-600 shrink-0" />
            <div>
              <p className="text-sm font-bold text-red-800">{name}</p>
              <p className="text-sm text-red-700">{error}</p>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>

      {/* HTML Preview Dialog */}
      <Dialog
        open={previewHtml !== null}
        onOpenChange={(open) => {
          if (!open) {
            setPreviewHtml(null);
            setPreviewName("");
          }
        }}
      >
        <DialogContent className="max-w-3xl max-h-[80vh] p-0">
          <DialogHeader className="p-4 border-b border-border">
            <DialogTitle className="font-mono text-sm uppercase tracking-widest">
              HTML Preview — {previewName}
            </DialogTitle>
          </DialogHeader>
          <div className="p-4 overflow-auto max-h-[65vh]">
            {previewHtml && (
              <iframe
                srcDoc={previewHtml}
                className="w-full min-h-[400px] brutalist-border bg-white"
                sandbox="allow-same-origin"
                title={`HTML preview for ${previewName}`}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
