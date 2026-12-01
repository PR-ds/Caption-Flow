"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Calendar, Edit3, FolderKanban, Plus, Search, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { PriorityLevel, Project, ProjectStatus, TeamMemberStat } from "@/lib/types";
import {
  Avatar,
  EmptyState,
  GlassCard,
  Modal,
  PriorityBadge,
  ProgressBar,
  StatusBadge,
  formatRelativeDate,
} from "@/components/ui/GlassCard";

const COLORS = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6"];

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [members, setMembers] = useState<TeamMemberStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [form, setForm] = useState({
    name: "",
    key: "",
    description: "",
    status: "active" as ProjectStatus,
    priority: "medium" as PriorityLevel,
    progress: 0,
    color: "#6366f1",
    due_date: "",
    member_ids: [] as string[],
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set("status", statusFilter);
      if (search.trim()) params.set("q", search.trim());
      const [projList, teamList] = await Promise.all([
        apiFetch<Project[]>(`/projects?${params.toString()}`),
        apiFetch<TeamMemberStat[]>("/team/members"),
      ]);
      setProjects(projList);
      setMembers(teamList);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: "",
      key: "",
      description: "",
      status: "active",
      priority: "medium",
      progress: 0,
      color: "#6366f1",
      due_date: "",
      member_ids: [],
    });
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (p: Project) => {
    setEditing(p);
    setForm({
      name: p.name,
      key: p.key,
      description: p.description || "",
      status: p.status,
      priority: p.priority,
      progress: p.progress,
      color: p.color,
      due_date: p.due_date ? p.due_date.slice(0, 10) : "",
      member_ids: p.members.map((m) => m.user_id),
    });
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      setError("Project name must be at least 2 characters.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: form.name.trim(),
        key: form.key.trim() || undefined,
        description: form.description || undefined,
        status: form.status,
        priority: form.priority,
        progress: Number(form.progress),
        color: form.color,
        due_date: form.due_date || null,
        member_ids: form.member_ids,
      };
      if (editing) {
        await apiFetch(`/projects/${editing.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch("/projects", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save project");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete project "${name}" and all its tasks?`)) return;
    await apiFetch(`/projects/${id}`, { method: "DELETE" });
    await loadData();
  };

  const toggleMember = (uid: string) => {
    setForm((prev) => ({
      ...prev,
      member_ids: prev.member_ids.includes(uid)
        ? prev.member_ids.filter((id) => id !== uid)
        : [...prev.member_ids, uid],
    }));
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Projects
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track status, priorities, assigned teams, and milestone completion
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-sky-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:opacity-95"
        >
          <Plus className="h-4 w-4" />
          New Project
        </button>
      </div>

      {/* Filters */}
      <GlassCard className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {["", "active", "planning", "on_hold", "completed"].map((st) => (
            <button
              key={st || "all"}
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium capitalize transition ${
                statusFilter === st
                  ? "bg-brand-500 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              {st ? st.replace(/_/g, " ") : "All"}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter projects..."
            className="w-full rounded-xl border border-slate-200 bg-white/80 py-1.5 pl-9 pr-3 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900/80"
          />
        </div>
      </GlassCard>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-52 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-6 w-6" />}
          title="No projects match your filter"
          description="Create your first project or clear active status filters."
          action={
            <button
              onClick={openCreate}
              className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Create Project
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <GlassCard key={p.id} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-bold text-white"
                    style={{ backgroundColor: p.color }}
                  >
                    {p.key}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEdit(p)}
                      aria-label={`Edit ${p.name}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 dark:hover:bg-slate-800"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(p.id, p.name)}
                      aria-label={`Delete ${p.name}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
                  {p.name}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {p.description || "No project description provided."}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <StatusBadge status={p.status} />
                  <PriorityBadge priority={p.priority} />
                </div>
              </div>

              <div className="mt-5 space-y-3 border-t border-slate-200/70 pt-4 dark:border-slate-800">
                <div>
                  <div className="mb-1.5 flex justify-between text-xs text-slate-500">
                    <span>
                      {p.completed_task_count}/{p.task_count} tasks done
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {p.progress}%
                    </span>
                  </div>
                  <ProgressBar value={p.progress} color={p.color} />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex -space-x-2">
                    {p.members.slice(0, 4).map((m) => (
                      <Avatar key={m.user_id} name={m.full_name} size="sm" />
                    ))}
                    {p.members.length > 4 && (
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        +{p.members.length - 4}
                      </span>
                    )}
                  </div>
                  {p.due_date && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                      <Calendar className="h-3 w-3" />
                      {formatRelativeDate(p.due_date)}
                    </span>
                  )}
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : "Create New Project"}
        subtitle="Configure project timeline, priority, and assigned teammates"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Project Name *
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Customer Portal Redesign"
                className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900/80"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Key (Optional)
              </label>
              <input
                disabled={Boolean(editing)}
                value={form.key}
                onChange={(e) => setForm({ ...form, key: e.target.value.toUpperCase() })}
                placeholder="CPR"
                className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm uppercase outline-none focus:border-brand-500 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900/80"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white/80 p-3 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900/80"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as ProjectStatus })}
                className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-900/80"
              >
                <option value="planning">Planning</option>
                <option value="active">Active</option>
                <option value="on_hold">On Hold</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Priority
              </label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as PriorityLevel })}
                className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-900/80"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Due Date
              </label>
              <input
                type="date"
                value={form.due_date}
                onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-900/80"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Accent Color & Progress ({form.progress}%)
            </label>
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex gap-2">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setForm({ ...form, color: c })}
                    className={`h-6 w-6 rounded-full transition ${
                      form.color === c ? "ring-2 ring-brand-500 ring-offset-2" : ""
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={form.progress}
                onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })}
                className="flex-1 accent-brand-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Assign Team Members
            </label>
            <div className="grid max-h-36 grid-cols-1 gap-2 overflow-y-auto rounded-xl border border-slate-200/80 p-2.5 dark:border-slate-800 sm:grid-cols-2">
              {members.map((m) => {
                const checked = form.member_ids.includes(m.id);
                return (
                  <label
                    key={m.id}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-slate-100 dark:hover:bg-slate-800/70"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleMember(m.id)}
                      className="rounded accent-brand-500"
                    />
                    <Avatar name={m.full_name} size="sm" />
                    <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                      {m.full_name}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-500">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-200/60 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-brand-600 px-5 py-2 text-xs font-semibold text-white shadow hover:bg-brand-500 disabled:opacity-50"
            >
              {saving ? "Saving..." : editing ? "Save Changes" : "Create Project"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
