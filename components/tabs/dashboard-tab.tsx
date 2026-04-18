"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { api, type DashboardStats } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Database, Brain } from "lucide-react";

export default function DashboardTab() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getDashboardStats()
      .then(setStats)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-40 w-full" />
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

  const cards = [
    {
      label: "Total Murid",
      value: stats?.total_students ?? 0,
      icon: Users,
      accent: "border-b-[3px] border-b-[#7089A8]",
    },
    {
      label: "Database Aktif",
      value: stats?.active_database ?? "-",
      icon: Database,
      accent: "border-b-[3px] border-b-[#435A76]",
    },
    {
      label: "LLM Engine",
      value: stats?.llm_engine ?? "-",
      icon: Brain,
      accent: "border-b-[3px] border-b-[#191919]",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cards.map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1, duration: 0.3 }}
            className={`bg-card brutalist-border p-6 ${card.accent} hover:bg-muted transition-colors`}
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
                {card.label}
              </span>
              <card.icon className="size-5 text-muted-foreground" />
            </div>
            <p className="text-3xl font-bold tracking-tight">{card.value}</p>
          </motion.div>
        ))}
      </div>

      {/* Status banner */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="brutalist-border p-4 bg-card flex items-center gap-3"
      >
        <div className="size-2 bg-green-500 rounded-full animate-pulse" />
        <span className="text-sm font-mono text-muted-foreground">
          SYSTEM ONLINE — Backend connected at{" "}
          <code className="text-foreground">localhost:8000</code>
        </span>
      </motion.div>
    </div>
  );
}
