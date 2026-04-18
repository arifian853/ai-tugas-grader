"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { api, type Student } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Upload, FileSpreadsheet, CheckCircle, AlertCircle } from "lucide-react";

export default function StudentsTab() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const fetchStudents = useCallback(() => {
    setLoading(true);
    api
      .getStudents()
      .then(setStudents)
      .catch(() => setStudents([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const handleUpload = async (file: File) => {
    if (!file.name.endsWith(".csv")) {
      setMessage({ text: "Hanya file CSV yang diterima!", type: "error" });
      return;
    }
    setUploading(true);
    setMessage(null);
    try {
      const res = await api.uploadStudents(file);
      setMessage({ text: res.message, type: "success" });
      fetchStudents();
    } catch (e) {
      setMessage({ text: (e as Error).message, type: "error" });
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleUpload(file);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleUpload(file);
    e.target.value = "";
  };

  return (
    <div className="space-y-6">
      {/* Upload Zone */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`relative flex flex-col items-center justify-center gap-3 p-10 cursor-pointer brutalist-border-2 transition-colors ${
            dragOver
              ? "bg-[#7089A8]/10 border-[#7089A8]"
              : "bg-card hover:bg-muted"
          }`}
        >
          <input
            type="file"
            accept=".csv"
            onChange={handleFileInput}
            className="hidden"
            id="csv-upload"
          />
          {uploading ? (
            <div className="flex items-center gap-2">
              <div className="size-5 border-2 border-[#7089A8] border-t-transparent animate-spin" />
              <span className="font-mono text-sm uppercase tracking-wider">
                Mengupload...
              </span>
            </div>
          ) : (
            <>
              <Upload className="size-8 text-muted-foreground" />
              <div className="text-center">
                <p className="font-medium">
                  Drop file CSV di sini, atau{" "}
                  <span className="text-[#7089A8] underline">klik untuk pilih</span>
                </p>
                <p className="text-xs text-muted-foreground mt-1 font-mono">
                  Format: CSV dengan kolom &quot;nama&quot;
                </p>
              </div>
            </>
          )}
        </label>
      </motion.div>

      {/* Message */}
      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className={`brutalist-border p-4 flex items-center gap-3 ${
              message.type === "success"
                ? "bg-green-50 border-green-600 text-green-800"
                : "bg-red-50 border-red-600 text-red-800"
            }`}
          >
            {message.type === "success" ? (
              <CheckCircle className="size-4 shrink-0" />
            ) : (
              <AlertCircle className="size-4 shrink-0" />
            )}
            <span className="text-sm font-medium">{message.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Students Table */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        <div className="flex items-center gap-2 mb-3">
          <FileSpreadsheet className="size-4 text-muted-foreground" />
          <h3 className="text-sm font-mono uppercase tracking-widest text-muted-foreground">
            Daftar Murid ({students.length})
          </h3>
        </div>

        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : students.length === 0 ? (
          <div className="brutalist-border p-10 text-center bg-card">
            <p className="text-muted-foreground text-sm">
              Belum ada data murid. Upload CSV dulu ya!
            </p>
          </div>
        ) : (
          <div className="brutalist-border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted hover:bg-muted">
                  <TableHead className="font-mono text-xs uppercase tracking-widest w-16">
                    No
                  </TableHead>
                  <TableHead className="font-mono text-xs uppercase tracking-widest">
                    Nama Murid
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students.map((student, i) => (
                  <motion.tr
                    key={student.nama}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.02 }}
                    className="border-b border-border hover:bg-muted/50 transition-colors"
                  >
                    <TableCell className="font-mono text-muted-foreground text-sm">
                      {i + 1}
                    </TableCell>
                    <TableCell className="font-medium">{student.nama}</TableCell>
                  </motion.tr>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </motion.div>
    </div>
  );
}
