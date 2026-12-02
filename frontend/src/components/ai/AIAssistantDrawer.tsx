"use client";

import React, { useEffect, useState } from "react";
import { Sparkles, X, Loader2, CheckCircle2, Wand2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { AIResponse, Project } from "@/lib/types";
import { cn } from "@/components/ui/GlassCard";

type AIMode =
  | "project_plan"
  | "task_breakdown"
  | "summarize_notes"
  | "productivity_insights"
  | "project_report";

const MODES: { id: AIMode; label: string; description: string }[] = [
  { id: "project_plan", label: "Project Plan", description: "Generate phased roadmap & milestones" },
  { id: "task_breakdown", label: "Task Breakdown", description: "Split an objective into tasks" },
  { id: "summarize_notes", label: "Meeting Notes", description: "Extract decisions & action items" },
  { id: "productivity_insights", label: "Productivity", description: "Analyze flow & bottlenecks" },
  { id: "project_report", label: "Status Report", description: "Automated stakeholder summary" },
];

export function AIAssistantDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<AIMode>("project_plan");
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState("");
  const [projectName, setProjectName] = useState("");
  const [inputText, setInputText] = useState("");
  const [timelineWeeks, setTimelineWeeks] = useState(6);
  const [teamSize, setTeamSize] = useState(4);
  const [audience, setAudience] = useState<"executive" | "engineering" | "stakeholder">("executive");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AIResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [importedMsg, setImportedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    apiFetch<Project[]>("/projects")
      .then((list) => {
        setProjects(list);
        if (list.length > 0 && !projectId) {
          setProjectId(list[0].id);
        }
      })
      .catch(() => {});
  }, [open, projectId]);

  if (!open) return null;

  const runAI = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setImportedMsg(null);
    try {
      let res: AIResponse;
      if (mode === "project_plan") {
        res = await apiFetch<AIResponse>("/ai/project-plan", {
          method: "POST",
          body: JSON.stringify({
            project_name: projectName || "New Initiative",
            goal: inputText || "Deliver enterprise platform v2",
            timeline_weeks: timelineWeeks,
            team_size: teamSize,
            project_id: projectId || null,
          }),
        });
      } else if (mode === "task_breakdown") {
        res = await apiFetch<AIResponse>("/ai/task-breakdown", {
          method: "POST",
          body: JSON.stringify({
            objective: inputText || "Launch unified notification center",
            project_id: projectId || null,
          }),
        });
      } else if (mode === "summarize_notes") {
        res = await apiFetch<AIResponse>("/ai/summarize-notes", {
          method: "POST",
          body: JSON.stringify({
            notes: inputText,
            project_id: projectId || null,
          }),
        });
      } else if (mode === "productivity_insights") {
        res = await apiFetch<AIResponse>("/ai/productivity-insights", {
          method: "POST",
          body: JSON.stringify({
            project_id: projectId || null,
          }),
        });
      } else {
        if (!projectId) throw new Error("Select a project to generate its report.");
        res = await apiFetch<AIResponse>("/ai/project-report", {
          method: "POST",
          body: JSON.stringify({
            project_id: projectId,
            audience,
          }),
        });
      }
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI request failed");
    } finally {
      setLoading(false);
    }
  };

  const createSuggestedTasks = async () => {
    const suggested = (result?.structured?.suggested_tasks as Array<{
      title: string;
      priority: string;
      estimated_hours?: number;
    }>) || [];
    if (!projectId || suggested.length === 0) return;
    setLoading(true);
    try {
      for (const item of suggested.slice(0, 5)) {
        await apiFetch("/tasks", {
          method: "POST",
          body: JSON.stringify({
            project_id: projectId,
            title: item.title,
            priority: item.priority || "medium",
            estimated_hours: item.estimated_hours || 4,
            status: "todo",
          }),
        });
      }
      setImportedMsg(`Added ${Math.min(5, suggested.length)} tasks to the selected project!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to import tasks");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-sm animate-fade-in">
      <div className="glass-panel flex h-full w-full max-w-xl flex-col border-l border-slate-200/70 shadow-2xl dark:border-slate-800 animate-slide-left">
        <div className="flex items-center justify-between border-b border-slate-200/70 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-sky-500 text-white shadow">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Project Flow AI Copilot
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Planning, task breakdowns, note summaries & reports
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex gap-1.5 overflow-x-auto border-b border-slate-200/70 px-6 py-3 dark:border-slate-800">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setMode(m.id);
                setResult(null);
                setError(null);
                setImportedMsg(null);
              }}
              className={cn(
                "shrink-0 rounded-xl px-3 py-1.5 text-xs font-medium transition",
                mode === m.id
                  ? "bg-brand-500 text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800/80 dark:text-slate-300"
              )}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          <form onSubmit={runAI} className="space-y-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {MODES.find((m) => m.id === mode)?.description}
            </p>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Target Project {mode === "project_report" ? "*" : "(Optional)"}
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900/80"
              >
                {mode !== "project_report" && <option value="">All Workspace Projects</option>}
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.key} — {p.name}
                  </option>
                ))}
              </select>
            </div>

            {mode === "project_plan" && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-1">
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Project Name
                  </label>
                  <input
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="Mobile App v2"
                    className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900/80"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Weeks
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={52}
                    value={timelineWeeks}
                    onChange={(e) => setTimelineWeeks(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900/80"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Team Size
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={teamSize}
                    onChange={(e) => setTeamSize(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900/80"
                  />
                </div>
              </div>
            )}

            {mode === "project_report" && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Report Audience
                </label>
                <select
                  value={audience}
                  onChange={(e) => setAudience(e.target.value as "executive" | "engineering" | "stakeholder")}
                  className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900/80"
                >
                  <option value="executive">Executive Leadership</option>
                  <option value="engineering">Engineering Team</option>
                  <option value="stakeholder">External Stakeholders</option>
                </select>
              </div>
            )}

            {(mode === "project_plan" || mode === "task_breakdown" || mode === "summarize_notes") && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  {mode === "summarize_notes"
                    ? "Paste Meeting Notes"
                    : mode === "task_breakdown"
                    ? "Feature or Objective"
                    : "Project Goal & Scope"}
                </label>
                <textarea
                  rows={4}
                  required={mode === "summarize_notes"}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={
                    mode === "summarize_notes"
                      ? "Paste raw sprint sync or stakeholder meeting notes..."
                      : mode === "task_breakdown"
                      ? "e.g., Build real-time document preview and version tagging"
                      : "Describe deliverables, target users, and constraints..."
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white/80 p-3 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900/80"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-sky-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md transition hover:opacity-95 disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
              {loading ? "Generating insights..." : "Run AI Assistant"}
            </button>
          </form>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-500">
              {error}
            </div>
          )}

          {importedMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-500">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {importedMsg}
            </div>
          )}

          {result && (
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/60">
              <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
                <span className="font-medium uppercase tracking-wider text-brand-500">
                  {result.feature.replace(/_/g, " ")}
                </span>
                <span>Engine: {result.provider}</span>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                {result.content}
              </pre>
              {mode === "task_breakdown" && projectId && Array.isArray(result.structured?.suggested_tasks) && (
                <button
                  onClick={createSuggestedTasks}
                  disabled={loading}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Create Suggested Tasks in Project
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
