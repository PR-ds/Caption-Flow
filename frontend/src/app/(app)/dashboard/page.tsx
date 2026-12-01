"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  FolderKanban,
  TrendingUp,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { DashboardOverview } from "@/lib/types";
import {
  Avatar,
  GlassCard,
  PriorityBadge,
  ProgressBar,
  StatusBadge,
  formatRelativeDate,
} from "@/components/ui/GlassCard";

const STATUS_COLORS: Record<string, string> = {
  backlog: "#64748b",
  todo: "#6366f1",
  in_progress: "#f59e0b",
  in_review: "#a855f7",
  done: "#10b981",
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<DashboardOverview>("/dashboard/overview")
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-56 animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-800/70" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
          ))}
        </div>
      </div>
    );
  }

  const { metrics } = data;
  const maxStatusCount = Math.max(1, ...data.task_status_breakdown.map((s) => s.count));

  const kpis = [
    {
      label: "Active Projects",
      value: metrics.active_projects,
      sub: `${metrics.total_projects} total projects`,
      icon: FolderKanban,
      accent: "text-brand-500 bg-brand-500/15",
    },
    {
      label: "Tasks Completed",
      value: metrics.completed_tasks,
      sub: `of ${metrics.total_tasks} tracked tasks`,
      icon: CheckCircle2,
      accent: "text-emerald-500 bg-emerald-500/15",
    },
    {
      label: "Upcoming Deadlines",
      value: metrics.upcoming_deadlines_count,
      sub: `${metrics.overdue_tasks} overdue items`,
      icon: CalendarClock,
      accent: "text-amber-500 bg-amber-500/15",
    },
    {
      label: "Team Velocity",
      value: `${metrics.velocity_percent}%`,
      sub: `${metrics.total_documents} shared docs`,
      icon: TrendingUp,
      accent: "text-sky-500 bg-sky-500/15",
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Workspace Overview
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time analytics across projects, sprint tasks, deadlines, and team activity
          </p>
        </div>
        <div className="flex gap-2.5">
          <Link
            href="/projects"
            className="rounded-xl border border-slate-200/80 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200/50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            View Projects
          </Link>
          <Link
            href="/tasks"
            className="rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white shadow hover:bg-brand-500"
          >
            Open Task Board
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <GlassCard key={kpi.label} className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {kpi.label}
                  </p>
                  <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {kpi.value}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">{kpi.sub}</p>
                </div>
                <div className={`rounded-xl p-2.5 ${kpi.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </GlassCard>
          );
        })}
      </div>

      {/* Analytics + Deadlines */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <GlassCard className="p-6 lg:col-span-7">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Task Progress Visualization
              </h2>
              <p className="text-xs text-slate-400">Distribution across workflow stages</p>
            </div>
            <span className="text-xs font-semibold text-brand-500">
              {metrics.velocity_percent}% Done
            </span>
          </div>

          <div className="space-y-4">
            {data.task_status_breakdown.map((row) => (
              <div key={row.status} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium capitalize text-slate-700 dark:text-slate-300">
                    {row.status.replace(/_/g, " ")}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {row.count}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.round((row.count / maxStatusCount) * 100)}%`,
                      backgroundColor: STATUS_COLORS[row.status] || "#6366f1",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-200/70 pt-4 dark:border-slate-800 sm:grid-cols-4">
            {data.priority_breakdown.map((p) => (
              <div
                key={p.priority}
                className="rounded-xl bg-slate-100/70 px-3 py-2.5 dark:bg-slate-900/60"
              >
                <p className="text-[11px] capitalize text-slate-400">{p.priority} Priority</p>
                <p className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white">{p.count}</p>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="p-6 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Upcoming Deadlines
            </h2>
            <Link
              href="/tasks"
              className="inline-flex items-center gap-1 text-xs font-medium text-brand-500 hover:underline"
            >
              All tasks <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {data.upcoming_deadlines.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">
              No urgent deadlines in the next 7 days.
            </p>
          ) : (
            <div className="space-y-3">
              {data.upcoming_deadlines.map((t) => (
                <Link
                  key={t.id}
                  href={`/tasks?task=${t.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/60 bg-white/50 p-3 transition hover:border-brand-500/40 dark:border-slate-800 dark:bg-slate-900/50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                      {t.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {t.project_key} · Due {formatRelativeDate(t.due_date)}
                    </p>
                  </div>
                  <PriorityBadge priority={t.priority} />
                </Link>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      {/* Active Projects + Activity Feed */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <GlassCard className="p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Active Projects
            </h2>
            <Link
              href="/projects"
              className="inline-flex items-center gap-1 text-xs font-medium text-brand-500 hover:underline"
            >
              Manage <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {data.active_projects.map((p) => (
              <Link
                key={p.id}
                href={`/projects?highlight=${p.id}`}
                className="rounded-xl border border-slate-200/70 bg-white/50 p-4 transition hover:border-brand-500/40 dark:border-slate-800 dark:bg-slate-900/50"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold tracking-wide text-brand-500">{p.key}</span>
                  <StatusBadge status={p.status} />
                </div>
                <h3 className="mt-2 truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {p.name}
                </h3>
                <div className="mt-3 space-y-1.5">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>
                      {p.completed_task_count}/{p.task_count} tasks
                    </span>
                    <span>{p.progress}%</span>
                  </div>
                  <ProgressBar value={p.progress} color={p.color} />
                </div>
              </Link>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="p-6 lg:col-span-5">
          <div className="mb-4 flex items-center gap-2">
            <Activity className="h-4 w-4 text-brand-500" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Recent Activity
            </h2>
          </div>
          <div className="space-y-3.5">
            {data.recent_activity.slice(0, 6).map((act) => (
              <div key={act.id} className="flex items-start gap-3">
                <Avatar name={act.actor_name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                    {act.summary}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {formatRelativeDate(act.created_at)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
