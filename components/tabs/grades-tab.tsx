"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { api, type GradeRecord } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { TableProperties, Copy, Info } from "lucide-react";

const TASK_COUNT = 17;
const TASK_COLUMNS = Array.from({ length: TASK_COUNT }, (_, i) => `tugas-${i + 1}`);

function getScoreColor(score: number | undefined): string {
  if (score === undefined) return "";
  if (score >= 80) return "bg-green-100 text-green-800 font-bold";
  if (score >= 60) return "bg-yellow-100 text-yellow-800 font-semibold";
  if (score >= 40) return "bg-orange-100 text-orange-800";
  return "bg-red-100 text-red-800";
}

export default function GradesTab() {
  const [grades, setGrades] = useState<GradeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copyAlert, setCopyAlert] = useState<string | null>(null);

  const handleCopyColumn = async (col: string) => {
    const scoresList = grades.map((record) => {
      const score = record.tasks?.[col]?.score;
      return score !== undefined ? score : 0;
    });
    const verticalScores = scoresList.join("\n");
    try {
      await navigator.clipboard.writeText(verticalScores);
      setCopyAlert(`Semua nilai ${col} berhasil dicopy!`);
      setTimeout(() => setCopyAlert(null), 3000);
    } catch (e) {
      console.error("Gagal copy nilai", e);
      setCopyAlert(`Gagal copy nilai ${col} ke clipboard.`);
      setTimeout(() => setCopyAlert(null), 3000);
    }
  };

  useEffect(() => {
    // Fetch both students (for canonical CSV/Airtable order) and grades
    Promise.all([api.getStudents(), api.getGrades()])
      .then(([students, gradesData]) => {
        // Build order map from students list (preserves name.csv / Airtable order)
        const orderMap = new Map<string, number>();
        students.forEach((s, idx) => orderMap.set(s.nama, idx));

        // Sort grades to match the canonical student order
        const sorted = [...gradesData].sort((a, b) => {
          const idxA = orderMap.get(a.nama) ?? Number.MAX_SAFE_INTEGER;
          const idxB = orderMap.get(b.nama) ?? Number.MAX_SAFE_INTEGER;
          return idxA - idxB;
        });
        setGrades(sorted);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-10 w-full" />
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="brutalist-border-2 p-6 bg-destructive/10 text-destructive">
        <p className="font-mono text-sm font-bold uppercase">Error</p>
        <p className="mt-1">{error}</p>
      </div>
    );
  }

  if (grades.length === 0) {
    return (
      <div className="brutalist-border p-10 text-center bg-card">
        <p className="text-muted-foreground text-sm">
          Belum ada data nilai. Upload murid dan mulai grading dulu!
        </p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="space-y-4 relative"
    >
      {/* Custom Shadcn Alert popup */}
      {copyAlert && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="fixed top-8 right-8 z-50 w-80 shadow-xl"
        >
          <Alert className="bg-[#435A76] border-none text-white brutalist-border flex items-center gap-3 py-3">
            <Info className="size-5 text-green-400" />
            <AlertDescription className="font-mono text-sm m-0 text-white">
              {copyAlert}
            </AlertDescription>
          </Alert>
        </motion.div>
      )}

      <div className="flex items-center gap-2">
        <TableProperties className="size-4 text-muted-foreground" />
        <h3 className="text-sm font-mono uppercase tracking-widest text-muted-foreground">
          Matriks Nilai — {grades.length} Murid × {TASK_COUNT} Tugas
        </h3>
      </div>

      <ScrollArea className="w-full brutalist-border">
        <div className="min-w-max">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted hover:bg-muted">
                <TableHead className="font-mono text-xs uppercase tracking-widest sticky left-0 bg-muted z-10 min-w-[50px]">
                  No
                </TableHead>
                <TableHead className="font-mono text-xs uppercase tracking-widest sticky left-[50px] bg-muted z-10 min-w-[180px]">
                  Nama
                </TableHead>
                {TASK_COLUMNS.map((col) => (
                  <TableHead
                    key={col}
                    className="font-mono text-xs uppercase tracking-widest text-center min-w-[70px] cursor-pointer hover:bg-blue-50 hover:text-blue-600 transition-colors group"
                    onClick={() => handleCopyColumn(col)}
                    title={`Click to copy all ${col} scores`}
                  >
                    <div className="flex flex-col items-center justify-center gap-1">
                      <span>{col.replace("tugas-", "T")}</span>
                      <Copy className="size-3 opacity-0 group-hover:opacity-100 transition-opacity text-blue-600" />
                    </div>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {grades.map((record, i) => (
                <TableRow
                  key={record.nama}
                  className="hover:bg-muted/50 transition-colors"
                >
                  <TableCell className="font-mono text-muted-foreground text-sm sticky left-0 bg-background z-10">
                    {i + 1}
                  </TableCell>
                  <TableCell className="font-medium sticky left-[50px] bg-background z-10 truncate max-w-[180px]">
                    {record.nama}
                  </TableCell>
                  {TASK_COLUMNS.map((col) => {
                    const task = record.tasks?.[col];
                    const score = task?.score;
                    return (
                      <TableCell
                        key={col}
                        className={`text-center text-sm font-mono ${getScoreColor(score)}`}
                      >
                        {score !== undefined ? score : "—"}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    </motion.div>
  );
}
