"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, FolderKanban, CheckSquare, Search, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { SearchResponse } from "@/lib/types";
import { StatusBadge, cn } from "@/components/ui/GlassCard";

type Scope = "all" | "projects" | "tasks" | "documents";

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<Scope>("all");
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !query.trim()) {
      setResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await apiFetch<SearchResponse>(
          `/search?q=${encodeURIComponent(query.trim())}&scope=${scope}`
        );
        setResults(res);
      } catch {
        setResults(null);
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [query, scope, open]);

  if (!open) return null;

  const navigate = (href: string) => {
    onClose();
    router.push(href);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 px-4 pt-20 backdrop-blur-sm animate-fade-in">
      <div className="glass-panel w-full max-w-2xl overflow-hidden rounded-2xl shadow-2xl animate-slide-up">
        <div className="flex items-center gap-3 border-b border-slate-200/70 px-4 py-3.5 dark:border-slate-800">
          <Search className="h-5 w-5 text-brand-500" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects, tasks, or documents..."
            className="w-full bg-transparent text-sm text-slate-900 placeholder-slate-400 outline-none dark:text-white"
          />
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 border-b border-slate-200/70 px-4 py-2 dark:border-slate-800">
          {(["all", "projects", "tasks", "documents"] as Scope[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setScope(tab)}
              className={cn(
                "rounded-lg px-2.5 py-1 text-xs font-medium capitalize transition",
                scope === tab
                  ? "bg-brand-500 text-white"
                  : "text-slate-500 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:bg-slate-800"
              )}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="max-h-96 overflow-y-auto p-3">
          {!query.trim() && (
            <p className="py-8 text-center text-sm text-slate-400">
              Type a keyword to search across Projects, Tasks, and Documents.
            </p>
          )}

          {loading && (
            <p className="py-6 text-center text-sm text-slate-400">Searching workspace...</p>
          )}

          {results && !loading && results.total_results === 0 && (
            <p className="py-8 text-center text-sm text-slate-400">
              No results matched &ldquo;{results.query}&rdquo;.
            </p>
          )}

          {results && !loading && (
            <div className="space-y-4">
              {results.projects.length > 0 && (
                <div>
                  <p className="mb-1.5 px-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Projects
                  </p>
                  {results.projects.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => navigate(`/projects?highlight=${p.id}`)}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800/70"
                    >
                      <div className="flex items-center gap-2.5">
                        <FolderKanban className="h-4 w-4 text-brand-500" />
                        <span className="font-medium text-slate-900 dark:text-white">{p.name}</span>
                        <span className="text-xs text-slate-400">{p.key}</span>
                      </div>
                      <StatusBadge status={p.status} />
                    </button>
                  ))}
                </div>
              )}

              {results.tasks.length > 0 && (
                <div>
                  <p className="mb-1.5 px-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Tasks
                  </p>
                  {results.tasks.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => navigate(`/tasks?task=${t.id}`)}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800/70"
                    >
                      <div className="flex items-center gap-2.5">
                        <CheckSquare className="h-4 w-4 text-sky-500" />
                        <span className="font-medium text-slate-900 dark:text-white">{t.title}</span>
                      </div>
                      <StatusBadge status={t.status} />
                    </button>
                  ))}
                </div>
              )}

              {results.documents.length > 0 && (
                <div>
                  <p className="mb-1.5 px-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Documents
                  </p>
                  {results.documents.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => navigate("/documents")}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800/70"
                    >
                      <div className="flex items-center gap-2.5">
                        <FileText className="h-4 w-4 text-emerald-500" />
                        <span className="font-medium text-slate-900 dark:text-white">{d.title}</span>
                      </div>
                      <span className="text-xs text-slate-400">{d.folder}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
