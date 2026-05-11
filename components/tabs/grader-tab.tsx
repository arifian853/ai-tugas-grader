"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { api, type StudentStatus, type GradeResult } from "@/lib/api";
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
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  RotateCcw,
} from "lucide-react";

// === SORT TYPES ===
type SortField = "default" | "name" | "status";
type SortDirection = "asc" | "desc";

function getStudentSortStatus(
  sub: StudentStatus,
  gradeResults: Map<string, GradeResult["result"]>
): number {
  // 0 = graded (highest priority when ascending), 1 = belum digrade (submitted), 2 = tidak ada tugas
  if (gradeResults.has(sub.student_name_csv)) return 0;
  if (sub.is_submitted) return 1;
  return 2;
}

// === MAIN COMPONENT ===
export default function GraderTab() {
  const [tasks, setTasks] = useState<string[]>([]);
  const [selectedTask, setSelectedTask] = useState<string>("");
  const [forceExt, setForceExt] = useState<string>("");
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

  // Sorting
  const [sortField, setSortField] = useState<SortField>("default");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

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
        if (next.size >= 20) return prev; // max 20
        next.add(name);
      }
      return next;
    });
  };

  // Select all eligible (max 5)
  const selectAllEligible = () => {
    const eligible = submissions
      .filter((s) => s.is_submitted && !gradeResults.has(s.student_name_csv))
      .map((s) => s.student_name_csv)
      .slice(0, 20);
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
        },
        forceExt === "none" ? undefined : forceExt || undefined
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
          },
          forceExt === "none" ? undefined : forceExt || undefined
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

  // Sorted submissions
  const sortedSubmissions = sortField === "default"
    ? submissions // preserve original CSV/Airtable order
    : [...submissions].sort((a, b) => {
        if (sortField === "name") {
          const cmp = a.student_name_csv.localeCompare(b.student_name_csv, "id");
          return sortDirection === "asc" ? cmp : -cmp;
        } else {
          // status sort
          const statusA = getStudentSortStatus(a, gradeResults);
          const statusB = getStudentSortStatus(b, gradeResults);
          if (statusA !== statusB) {
            return sortDirection === "asc" ? statusA - statusB : statusB - statusA;
          }
          // secondary: name asc
          return a.student_name_csv.localeCompare(b.student_name_csv, "id");
        }
      });

  const toggleSort = (field: SortField) => {
    if (field === "default") {
      setSortField("default");
      setSortDirection("asc");
      return;
    }
    if (sortField === field) {
      setSortDirection((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (field === "default") return null;
    if (sortField !== field) return <ArrowUpDown className="size-3 opacity-40" />;
    return sortDirection === "asc" ? (
      <ArrowUp className="size-3" />
    ) : (
      <ArrowDown className="size-3" />
    );
  };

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
        
        {/* Step A.2: Manual Override */}
        <div className="flex items-center gap-2 mt-4 mb-3">
          <FolderSearch className="size-4 text-muted-foreground" />
          <span className="text-sm font-mono uppercase tracking-widest text-muted-foreground">
            Manual Override (Opsional)
          </span>
        </div>
        <Select value={forceExt} onValueChange={setForceExt}>
          <SelectTrigger className="w-64 brutalist-border font-mono">
            <SelectValue placeholder="Auto Deteksi (Bawaan)" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none" className="font-mono">
              Auto Deteksi (Bawaan)
            </SelectItem>
            <SelectItem value="py" className="font-mono">
              Hanya File .py
            </SelectItem>
            <SelectItem value="ipynb" className="font-mono">
              Hanya File .ipynb
            </SelectItem>
          </SelectContent>
        </Select>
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
              {checkedStudents.size}/20 dipilih
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={selectAllEligible}
              className="brutalist-border font-mono text-xs"
            >
              Pilih Semua (Maks 20)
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
                {/* Sort Controls */}
                <div className="flex items-center gap-2 px-4 py-2.5 bg-muted/60 border-b border-border">
                  <ArrowUpDown className="size-3.5 text-muted-foreground" />
                  <span className="text-xs font-mono uppercase tracking-widest text-muted-foreground mr-1">Urutkan:</span>
                  <button
                    onClick={() => toggleSort("default")}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono rounded brutalist-border transition-colors ${
                      sortField === "default"
                        ? "bg-[#435A76] text-white border-[#435A76]"
                        : "bg-background hover:bg-muted"
                    }`}
                  >
                    <RotateCcw className="size-3" />
                    Default
                  </button>
                  <button
                    onClick={() => toggleSort("name")}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono rounded brutalist-border transition-colors ${
                      sortField === "name"
                        ? "bg-[#435A76] text-white border-[#435A76]"
                        : "bg-background hover:bg-muted"
                    }`}
                  >
                    Nama
                    <SortIcon field="name" />
                  </button>
                  <button
                    onClick={() => toggleSort("status")}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono rounded brutalist-border transition-colors ${
                      sortField === "status"
                        ? "bg-[#435A76] text-white border-[#435A76]"
                        : "bg-background hover:bg-muted"
                    }`}
                  >
                    Status
                    <SortIcon field="status" />
                  </button>
                  <span className="text-xs text-muted-foreground ml-2">
                    {sortField === "default"
                      ? "Urutan Airtable"
                      : sortField === "name"
                        ? sortDirection === "asc" ? "A → Z" : "Z → A"
                        : sortDirection === "asc" ? "Graded → Belum → Kosong" : "Kosong → Belum → Graded"
                    }
                  </span>
                </div>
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
                            Math.min(eligibleCount, 20)
                          }
                          onChange={(e) => {
                            if (e.target.checked) selectAllEligible();
                            else clearSelection();
                          }}
                        />
                      </TableHead>
                      <TableHead
                        className="font-mono text-xs uppercase tracking-widest cursor-pointer select-none hover:text-foreground transition-colors"
                        onClick={() => toggleSort("name")}
                      >
                        <span className="inline-flex items-center gap-1">
                          Nama Murid
                          <SortIcon field="name" />
                        </span>
                      </TableHead>
                      <TableHead className="font-mono text-xs uppercase tracking-widest">
                        GitHub
                      </TableHead>
                      <TableHead
                        className="font-mono text-xs uppercase tracking-widest text-center cursor-pointer select-none hover:text-foreground transition-colors"
                        onClick={() => toggleSort("status")}
                      >
                        <span className="inline-flex items-center gap-1 justify-center">
                          Status
                          <SortIcon field="status" />
                        </span>
                      </TableHead>
                      <TableHead className="font-mono text-xs uppercase tracking-widest text-right">
                        Aksi
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedSubmissions.map((sub) => {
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
                                disabled={!isChecked && checkedStudents.size >= 20}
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
                            {gradeResults.has(sub.student_name_csv) ? (
                              <Badge
                                variant="outline"
                                className="bg-green-50 text-green-700 border-green-300 gap-1"
                              >
                                <CheckCircle className="size-3" />
                                Sudah Digrade
                              </Badge>
                            ) : sub.is_submitted ? (
                              <Badge
                                variant="outline"
                                className="bg-yellow-50 text-yellow-700 border-yellow-400 gap-1"
                              >
                                <AlertCircle className="size-3" />
                                Belum Digrade
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="bg-red-50 text-red-600 border-red-300 gap-1"
                              >
                                <XCircle className="size-3" />
                                Tidak Ada Tugas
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
