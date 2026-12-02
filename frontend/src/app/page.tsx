"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  CheckSquare,
  FileText,
  FolderKanban,
  Moon,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
} from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { GlassCard } from "@/components/ui/GlassCard";

const CAPABILITIES = [
  {
    icon: FolderKanban,
    title: "Structured Project Tracking",
    desc: "Manage initiatives with priority levels, team assignments, status indicators, and real-time progress bars.",
  },
  {
    icon: CheckSquare,
    title: "Kanban & List Workflows",
    desc: "Drag-and-drop task cards across columns, inspect nested subtasks, set deadlines, and discuss in threads.",
  },
  {
    icon: Bot,
    title: "Built-in AI Copilot",
    desc: "Generate project plans, split objectives into tasks, summarize meeting notes, and export status reports.",
  },
  {
    icon: FileText,
    title: "Unified Document Center",
    desc: "Upload specifications, organize files by project folders, preview recent uploads, and search instantaneously.",
  },
  {
    icon: Users,
    title: "Team Collaboration & @Mentions",
    desc: "Stay aligned with a live activity feed, pinned project discussions, and real-time mention notifications.",
  },
  {
    icon: ShieldCheck,
    title: "Enterprise Admin Oversight",
    desc: "Manage workspace roles, monitor audit logs, oversee all projects, and configure global settings.",
  },
];

export default function HomePage() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen ambient-mesh">
      {/* Top Navbar */}
      <header className="glass-panel sticky top-0 z-30 border-b border-slate-200/70 dark:border-slate-800">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-sky-500 font-bold text-white shadow">
              PF
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              Project Flow
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300 md:flex">
            <a href="#features" className="hover:text-brand-500 transition">Features</a>
            <a href="#ai-copilot" className="hover:text-brand-500 transition">AI Copilot</a>
            <a href="#workflow" className="hover:text-brand-500 transition">Workflow</a>
          </nav>

          <div className="flex items-center gap-3">
            <button
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="rounded-xl border border-slate-200/80 p-2 text-slate-600 transition hover:bg-slate-200/60 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              href="/login"
              className="rounded-xl px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200/60 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-600 to-sky-500 px-4 py-2 text-sm font-semibold text-white shadow-md transition hover:opacity-95"
            >
              Open Workspace
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 lg:pt-24">
        <div className="mx-auto max-w-3xl text-center animate-slide-up">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand-500/30 bg-brand-500/10 px-3.5 py-1 text-xs font-semibold text-brand-600 dark:text-brand-300">
            <Sparkles className="h-3.5 w-3.5" />
            Every Feature Included by Default — Zero Paywalls
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-6xl">
            Ship ambitious projects with{" "}
            <span className="bg-gradient-to-r from-brand-500 via-sky-500 to-emerald-400 bg-clip-text text-transparent">
              AI-assisted clarity
            </span>
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-slate-600 dark:text-slate-300">
            Project Flow unites project planning, drag-and-drop Kanban tasks, team discussions,
            document management, global search, and an integrated AI Copilot in one fast workspace.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-sky-500 px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:opacity-95 sm:w-auto"
            >
              Launch Workspace Demo
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/register"
              className="glass-panel inline-flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-slate-800 transition hover:border-brand-500/40 dark:text-white sm:w-auto"
            >
              Create Free Account
            </Link>
          </div>
        </div>

        {/* Interactive Workspace Preview */}
        <GlassCard className="mt-14 overflow-hidden p-4 sm:p-6">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="rounded-xl border border-slate-200/70 bg-white/70 p-4 dark:border-slate-800 dark:bg-slate-900/70 lg:col-span-8">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    PF-CORE · Active Sprint Board
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                  <Search className="h-3 w-3" /> Cmd + K Search
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  { col: "Todo", items: ["Executive status report API", "OAuth redirect checks"] },
                  { col: "In Progress", items: ["Cmd+K global search", "Meeting notes extractor"] },
                  { col: "Done", items: ["Drag-and-drop Kanban", "Architecture brief v2"] },
                ].map((lane) => (
                  <div
                    key={lane.col}
                    className="rounded-xl bg-slate-100/70 p-3 dark:bg-slate-950/50"
                  >
                    <p className="mb-2.5 text-xs font-semibold text-slate-500">{lane.col}</p>
                    <div className="space-y-2">
                      {lane.items.map((title) => (
                        <div
                          key={title}
                          className="rounded-lg border border-slate-200/80 bg-white p-2.5 text-xs font-medium text-slate-700 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                        >
                          {title}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div
              id="ai-copilot"
              className="rounded-xl border border-brand-500/20 bg-gradient-to-br from-brand-500/10 to-sky-500/10 p-4 lg:col-span-4"
            >
              <div className="mb-3 flex items-center gap-2 text-brand-500">
                <Sparkles className="h-4 w-4" />
                <span className="text-xs font-bold uppercase tracking-wider">AI Copilot Output</span>
              </div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Sprint 14 Productivity Insight
              </p>
              <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  Velocity up 18% with 2 urgent items prioritized for tomorrow.
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  Recommended 5 subtasks generated from product spec.
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  Meeting notes summarized into 3 assigned action items.
                </li>
              </ul>
            </div>
          </div>
        </GlassCard>
      </section>

      {/* Capabilities Grid */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-10 max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Everything modern product teams need, unlocked out of the box
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Designed with the speed of Linear, clarity of Notion, and flexibility of Asana.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <GlassCard key={cap.title} className="p-6 hover:-translate-y-0.5">
                <div className="mb-4 inline-flex rounded-xl bg-brand-500/15 p-2.5 text-brand-500">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  {cap.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {cap.desc}
                </p>
              </GlassCard>
            );
          })}
        </div>
      </section>

      {/* Workflow Footer Strip */}
      <section id="workflow" className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6">
        <GlassCard className="flex flex-col items-start justify-between gap-6 p-8 md:flex-row md:items-center">
          <div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">
              Ready to streamline your team&apos;s delivery?
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Sign in with the seeded enterprise workspace or create a new account in seconds.
            </p>
          </div>
          <Link
            href="/login"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white shadow hover:bg-brand-500"
          >
            Get Started Now
            <ArrowRight className="h-4 w-4" />
          </Link>
        </GlassCard>
      </section>
    </div>
  );
}
