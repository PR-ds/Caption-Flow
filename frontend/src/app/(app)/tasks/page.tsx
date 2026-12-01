"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Circle,
  Columns3,
  List,
  MessageSquare,
  Plus,
  Send,
  Trash2,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import {
  PriorityLevel,
  Project,
  Task,
  TaskStatus,
  TeamMemberStat,
} from "@/lib/types";
import {
  Avatar,
  GlassCard,
  Modal,
  PriorityBadge,
  StatusBadge,
  cn,
  formatRelativeDate,
} from "@/components/ui/GlassCard";

const COLUMNS: { id: TaskStatus; label: string; dot: string }[] = [
  { id: "backlog", label: "Backlog", dot: "bg-slate-400" },
  { id: "todo", label: "Todo", dot: "bg-indigo-500" },
  { id: "in_progress", label: "In Progress", dot: "bg-amber-500" },
  { id: "in_review", label: "In Review", dot: "bg-purple-500" },
  { id: "done", label: "Done", dot: "bg-emerald-500" },
];

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [members, setMembers] = useState<TeamMemberStat[]>([]);
  const [loading, setLoading] = useState(true);

  const [view, setView] = useState<"kanban" | "list">("kanban");
  const [projectFilter, setProjectFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newTask, setNewTask] = useState({
    project_id: "",
    title: "",
    description: "",
    status: "todo" as TaskStatus,
    priority: "medium" as PriorityLevel,
    assignee_id: "",
    due_date: "",
    estimated_hours: "",
  });

  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [subtaskTitle, setSubtaskTitle] = useState("");
  const [commentText, setCommentText] = useState("");
  const [saving, setSaving] = useState(false);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (projectFilter) params.set("project_id", projectFilter);
      if (priorityFilter) params.set("priority", priorityFilter);

      const [taskList, projList, teamList] = await Promise.all([
        apiFetch<Task[]>(`/tasks?${params.toString()}`),
        apiFetch<Project[]>("/projects"),
        apiFetch<TeamMemberStat[]>("/team/members"),
      ]);
      setTasks(taskList);
      setProjects(projList);
      setMembers(teamList);
      if (projList.length > 0 && !newTask.project_id) {
        setNewTask((prev) => ({ ...prev, project_id: projList[0].id }));
      }
    } finally {
      setLoading(false);
    }
  }, [projectFilter, priorityFilter, newTask.project_id]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const openTaskDetail = async (taskId: string) => {
    const full = await apiFetch<Task>(`/tasks/${taskId}`);
    setSelectedTask(full);
  };

  const handleDrop = async (targetStatus: TaskStatus) => {
    setDragOverCol(null);
    if (!draggedTaskId) return;
    const task = tasks.find((t) => t.id === draggedTaskId);
    setDraggedTaskId(null);
    if (!task || task.status === targetStatus) return;

    // Optimistic update
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: targetStatus } : t))
    );
    try {
      await apiFetch(`/tasks/${task.id}/move`, {
        method: "POST",
        body: JSON.stringify({ status: targetStatus, position: 0 }),
      });
    } catch {
      await loadWorkspace();
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.project_id || !newTask.title.trim()) return;
    setSaving(true);
    try {
      await apiFetch("/tasks", {
        method: "POST",
        body: JSON.stringify({
          project_id: newTask.project_id,
          title: newTask.title.trim(),
          description: newTask.description || undefined,
          status: newTask.status,
          priority: newTask.priority,
          assignee_id: newTask.assignee_id || null,
          due_date: newTask.due_date ? new Date(newTask.due_date).toISOString() : null,
          estimated_hours: newTask.estimated_hours ? Number(newTask.estimated_hours) : null,
        }),
      });
      setCreateOpen(false);
      setNewTask((prev) => ({ ...prev, title: "", description: "", due_date: "", estimated_hours: "" }));
      await loadWorkspace();
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateSelected = async (updates: Partial<{
    status: TaskStatus;
    priority: PriorityLevel;
    assignee_id: string | null;
  }>) => {
    if (!selectedTask) return;
    const updated = await apiFetch<Task>(`/tasks/${selectedTask.id}`, {
      method: "PATCH",
      body: JSON.stringify(updates),
    });
    setSelectedTask(updated);
    await loadWorkspace();
  };

  const handleAddSubtask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask || !subtaskTitle.trim()) return;
    await apiFetch("/tasks", {
      method: "POST",
      body: JSON.stringify({
        project_id: selectedTask.project_id,
        parent_task_id: selectedTask.id,
        title: subtaskTitle.trim(),
        status: "todo",
        priority: selectedTask.priority,
      }),
    });
    setSubtaskTitle("");
    await openTaskDetail(selectedTask.id);
    await loadWorkspace();
  };

  const handleToggleSubtask = async (subId: string, currentStatus: TaskStatus) => {
    if (!selectedTask) return;
    const next = currentStatus === "done" ? "todo" : "done";
    await apiFetch(`/tasks/${subId}`, {
      method: "PATCH",
      body: JSON.stringify({ status: next }),
    });
    await openTaskDetail(selectedTask.id);
    await loadWorkspace();
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask || !commentText.trim()) return;
    await apiFetch(`/tasks/${selectedTask.id}/comments`, {
      method: "POST",
      body: JSON.stringify({ content: commentText.trim() }),
    });
    setCommentText("");
    await openTaskDetail(selectedTask.id);
    await loadWorkspace();
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm("Delete this task permanently?")) return;
    await apiFetch(`/tasks/${taskId}`, { method: "DELETE" });
    setSelectedTask(null);
    await loadWorkspace();
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Task Management
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Drag and drop Kanban cards, switch to List view, or manage subtasks and comments
          </p>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-sky-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:opacity-95"
        >
          <Plus className="h-4 w-4" />
          New Task
        </button>
      </div>

      {/* Toolbar */}
      <GlassCard className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white/80 px-3 py-1.5 text-xs font-medium outline-none dark:border-slate-700 dark:bg-slate-900/80"
          >
            <option value="">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.key} — {p.name}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white/80 px-3 py-1.5 text-xs font-medium outline-none dark:border-slate-700 dark:bg-slate-900/80"
          >
            <option value="">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        <div className="inline-flex rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800/80">
          <button
            onClick={() => setView("kanban")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition",
              view === "kanban"
                ? "bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white"
                : "text-slate-500"
            )}
          >
            <Columns3 className="h-3.5 w-3.5" />
            Kanban
          </button>
          <button
            onClick={() => setView("list")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition",
              view === "list"
                ? "bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white"
                : "text-slate-500"
            )}
          >
            <List className="h-3.5 w-3.5" />
            List
          </button>
        </div>
      </GlassCard>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
          {COLUMNS.map((c) => (
            <div key={c.id} className="h-72 animate-pulse rounded-2xl bg-slate-200/60 dark:bg-slate-800/60" />
          ))}
        </div>
      ) : view === "kanban" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-5">
          {COLUMNS.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col.id);
            const isOver = dragOverCol === col.id;
            return (
              <div
                key={col.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverCol(col.id);
                }}
                onDragLeave={() => setDragOverCol(null)}
                onDrop={() => handleDrop(col.id)}
                className={cn(
                  "glass-panel flex min-h-[420px] flex-col rounded-2xl p-3 transition",
                  isOver && "ring-2 ring-brand-500 bg-brand-500/5"
                )}
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${col.dot}`} />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      {col.label}
                    </h3>
                  </div>
                  <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {colTasks.length}
                  </span>
                </div>

                <div className="flex-1 space-y-2.5">
                  {colTasks.map((t) => {
                    const doneSub = t.subtasks.filter((s) => s.status === "done").length;
                    return (
                      <div
                        key={t.id}
                        draggable
                        onDragStart={() => setDraggedTaskId(t.id)}
                        onDragEnd={() => {
                          setDraggedTaskId(null);
                          setDragOverCol(null);
                        }}
                        onClick={() => openTaskDetail(t.id)}
                        className="cursor-pointer rounded-xl border border-slate-200/80 bg-white/90 p-3.5 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-500/40 dark:border-slate-800 dark:bg-slate-900/90"
                      >
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-brand-500">
                            {t.project_key}
                          </span>
                          <PriorityBadge priority={t.priority} />
                        </div>

                        <p className="text-sm font-medium leading-snug text-slate-900 dark:text-white">
                          {t.title}
                        </p>

                        <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
                          <div className="flex items-center gap-2.5">
                            {t.subtasks.length > 0 && (
                              <span>
                                {doneSub}/{t.subtasks.length} sub
                              </span>
                            )}
                            {t.comment_count > 0 && (
                              <span className="inline-flex items-center gap-1">
                                <MessageSquare className="h-3 w-3" />
                                {t.comment_count}
                              </span>
                            )}
                            {t.due_date && (
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {formatRelativeDate(t.due_date)}
                              </span>
                            )}
                          </div>
                          {t.assignee_name && <Avatar name={t.assignee_name} size="sm" />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <GlassCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200/70 bg-slate-50/70 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-900/60">
                <tr>
                  <th className="px-4 py-3">Task</th>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Assignee</th>
                  <th className="px-4 py-3">Due Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800">
                {tasks.map((t) => (
                  <tr
                    key={t.id}
                    onClick={() => openTaskDetail(t.id)}
                    className="cursor-pointer transition hover:bg-slate-100/60 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                      {t.title}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-brand-500">
                      {t.project_key}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="px-4 py-3">
                      <PriorityBadge priority={t.priority} />
                    </td>
                    <td className="px-4 py-3">
                      {t.assignee_name ? (
                        <div className="flex items-center gap-2">
                          <Avatar name={t.assignee_name} size="sm" />
                          <span className="text-xs">{t.assignee_name}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-400">
                      {formatRelativeDate(t.due_date)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {/* Create Task Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create New Task"
        subtitle="Add a task with deadline, priority, and assignee"
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Project *
            </label>
            <select
              required
              value={newTask.project_id}
              onChange={(e) => setNewTask({ ...newTask, project_id: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-900/80"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.key} — {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Task Title *
            </label>
            <input
              required
              value={newTask.title}
              onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
              placeholder="e.g., Implement OAuth callback guard"
              className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900/80"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Description
            </label>
            <textarea
              rows={3}
              value={newTask.description}
              onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white/80 p-3 text-sm outline-none dark:border-slate-700 dark:bg-slate-900/80"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Status
              </label>
              <select
                value={newTask.status}
                onChange={(e) => setNewTask({ ...newTask, status: e.target.value as TaskStatus })}
                className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-900/80"
              >
                {COLUMNS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Priority
              </label>
              <select
                value={newTask.priority}
                onChange={(e) =>
                  setNewTask({ ...newTask, priority: e.target.value as PriorityLevel })
                }
                className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-900/80"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Assignee
              </label>
              <select
                value={newTask.assignee_id}
                onChange={(e) => setNewTask({ ...newTask, assignee_id: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-900/80"
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.full_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Deadline
              </label>
              <input
                type="date"
                value={newTask.due_date}
                onChange={(e) => setNewTask({ ...newTask, due_date: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-900/80"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-brand-600 px-5 py-2 text-xs font-semibold text-white shadow hover:bg-brand-500"
            >
              {saving ? "Creating..." : "Create Task"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Task Detail Modal (Subtasks + Comments) */}
      <Modal
        open={Boolean(selectedTask)}
        onClose={() => setSelectedTask(null)}
        title={selectedTask?.title || "Task Details"}
        subtitle={`${selectedTask?.project_key || ""} · ${selectedTask?.project_name || ""}`}
        maxWidth="max-w-2xl"
      >
        {selectedTask && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-400">Status</label>
                <select
                  value={selectedTask.status}
                  onChange={(e) =>
                    handleUpdateSelected({ status: e.target.value as TaskStatus })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-900/80"
                >
                  {COLUMNS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-400">
                  Priority
                </label>
                <select
                  value={selectedTask.priority}
                  onChange={(e) =>
                    handleUpdateSelected({ priority: e.target.value as PriorityLevel })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-900/80"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-400">
                  Assignee
                </label>
                <select
                  value={selectedTask.assignee_id || ""}
                  onChange={(e) =>
                    handleUpdateSelected({ assignee_id: e.target.value || null })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-900/80"
                >
                  <option value="">Unassigned</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.full_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {selectedTask.description && (
              <p className="rounded-xl bg-slate-100/70 p-3.5 text-sm text-slate-700 dark:bg-slate-900/60 dark:text-slate-200">
                {selectedTask.description}
              </p>
            )}

            {/* Subtasks */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Subtasks ({selectedTask.subtasks.length})
              </h3>
              <div className="space-y-1.5">
                {selectedTask.subtasks.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => handleToggleSubtask(sub.id, sub.status)}
                    className="flex w-full items-center gap-2.5 rounded-xl border border-slate-200/70 px-3 py-2 text-left text-xs hover:bg-slate-100 dark:border-slate-800 dark:hover:bg-slate-800/50"
                  >
                    {sub.status === "done" ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <Circle className="h-4 w-4 text-slate-400" />
                    )}
                    <span
                      className={
                        sub.status === "done" ? "line-through text-slate-400" : "font-medium"
                      }
                    >
                      {sub.title}
                    </span>
                  </button>
                ))}
              </div>
              <form onSubmit={handleAddSubtask} className="flex gap-2">
                <input
                  value={subtaskTitle}
                  onChange={(e) => setSubtaskTitle(e.target.value)}
                  placeholder="Add a subtask..."
                  className="flex-1 rounded-xl border border-slate-200 bg-white/80 px-3 py-1.5 text-xs outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900/80"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white dark:bg-brand-600"
                >
                  Add
                </button>
              </form>
            </div>

            {/* Comments */}
            <div className="space-y-3 border-t border-slate-200/70 pt-4 dark:border-slate-800">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Comments ({selectedTask.comments.length}) — tag teammates with @name
              </h3>
              <div className="max-h-48 space-y-2.5 overflow-y-auto">
                {selectedTask.comments.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-start gap-2.5 rounded-xl bg-slate-100/70 p-3 dark:bg-slate-900/60"
                  >
                    <Avatar name={c.author_name} size="sm" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {c.author_name}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {formatRelativeDate(c.created_at)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                        {c.content}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <form onSubmit={handleAddComment} className="flex gap-2">
                <input
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write a comment or @mention a teammate..."
                  className="flex-1 rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900/80"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white"
                >
                  <Send className="h-3.5 w-3.5" />
                  Post
                </button>
              </form>
            </div>

            <div className="flex justify-end border-t border-slate-200/70 pt-3 dark:border-slate-800">
              <button
                type="button"
                onClick={() => handleDeleteTask(selectedTask.id)}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-rose-500 hover:bg-rose-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Task
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
