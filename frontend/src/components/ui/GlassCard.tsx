"use client";

import React from "react";
import { X } from "lucide-react";
import { PriorityLevel, ProjectStatus, TaskStatus } from "@/lib/types";

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function GlassCard({
  children,
  className = "",
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={cn(
        "glass-panel rounded-2xl shadow-sm transition-all duration-200",
        onClick && "cursor-pointer hover:border-brand-500/40 hover:shadow-md",
        className
      )}
    >
      {children}
    </div>
  );
}

const PRIORITY_STYLES: Record<PriorityLevel, string> = {
  low: "bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20",
  medium: "bg-sky-500/10 text-sky-600 dark:text-sky-300 border-sky-500/20",
  high: "bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-500/20",
  urgent: "bg-rose-500/10 text-rose-600 dark:text-rose-300 border-rose-500/20",
};

const STATUS_STYLES: Record<string, string> = {
  backlog: "bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20",
  todo: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border-indigo-500/20",
  in_progress: "bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-500/20",
  in_review: "bg-purple-500/10 text-purple-600 dark:text-purple-300 border-purple-500/20",
  done: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border-emerald-500/20",
  planning: "bg-sky-500/10 text-sky-600 dark:text-sky-300 border-sky-500/20",
  active: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border-emerald-500/20",
  on_hold: "bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-500/20",
  completed: "bg-brand-500/10 text-brand-600 dark:text-brand-300 border-brand-500/20",
  archived: "bg-slate-500/10 text-slate-500 border-slate-500/20",
};

export function PriorityBadge({ priority }: { priority: PriorityLevel }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize",
        PRIORITY_STYLES[priority] || PRIORITY_STYLES.medium
      )}
    >
      {priority}
    </span>
  );
}

export function StatusBadge({ status }: { status: TaskStatus | ProjectStatus | string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize",
        STATUS_STYLES[status] || STATUS_STYLES.todo
      )}
    >
      {status.replace(/_/g, " ")}
    </span>
  );
}

export function ProgressBar({
  value,
  color = "#6366f1",
  className = "",
}: {
  value: number;
  color?: string;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800", className)}>
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{ width: `${clamped}%`, backgroundColor: color }}
      />
    </div>
  );
}

export function Avatar({
  name,
  size = "md",
}: {
  name: string;
  size?: "sm" | "md" | "lg";
}) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join("");
  const sizeClass =
    size === "sm"
      ? "h-6 w-6 text-[10px]"
      : size === "lg"
      ? "h-12 w-12 text-base"
      : "h-8 w-8 text-xs";

  return (
    <div
      title={name}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-sky-500 font-semibold text-white ring-2 ring-white/80 dark:ring-slate-900",
        sizeClass
      )}
    >
      {initials || "CF"}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = "max-w-xl",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm animate-fade-in">
      <div
        className={cn(
          "glass-panel relative max-h-[90vh] w-full overflow-y-auto rounded-2xl p-6 shadow-2xl animate-slide-up",
          maxWidth
        )}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{title}</h2>
            {subtitle && (
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
            )}
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <GlassCard className="flex flex-col items-center justify-center p-10 text-center">
      <div className="mb-3 rounded-2xl bg-brand-500/10 p-3 text-brand-500">{icon}</div>
      <h3 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </GlassCard>
  );
}

export function formatRelativeDate(dateStr?: string | null): string {
  if (!dateStr) return "No date";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "Invalid date";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}
