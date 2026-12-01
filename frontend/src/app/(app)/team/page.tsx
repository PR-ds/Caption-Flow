"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Activity, MessageSquare, Pin, Plus, Send, Users } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { ActivityLog, Discussion, Project, TeamMemberStat } from "@/lib/types";
import { Avatar, GlassCard, Modal, formatRelativeDate } from "@/components/ui/GlassCard";

export default function TeamPage() {
  const [members, setMembers] = useState<TeamMemberStat[]>([]);
  const [discussions, setDiscussions] = useState<Discussion[]>([]);
  const [activity, setActivity] = useState<ActivityLog[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const [newOpen, setNewOpen] = useState(false);
  const [form, setForm] = useState({
    project_id: "",
    title: "",
    body: "",
    is_pinned: false,
  });

  const loadTeam = useCallback(async () => {
    const [m, d, a, p] = await Promise.all([
      apiFetch<TeamMemberStat[]>("/team/members"),
      apiFetch<Discussion[]>("/team/discussions"),
      apiFetch<ActivityLog[]>("/team/activity?limit=15"),
      apiFetch<Project[]>("/projects"),
    ]);
    setMembers(m);
    setDiscussions(d);
    setActivity(a);
    setProjects(p);
  }, []);

  useEffect(() => {
    loadTeam();
  }, [loadTeam]);

  const createDiscussion = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/team/discussions", {
      method: "POST",
      body: JSON.stringify({
        project_id: form.project_id || null,
        title: form.title,
        body: form.body,
        is_pinned: form.is_pinned,
      }),
    });
    setNewOpen(false);
    setForm({ project_id: "", title: "", body: "", is_pinned: false });
    await loadTeam();
  };

  const sendReply = async (discussionId: string) => {
    const body = (replyDrafts[discussionId] || "").trim();
    if (!body) return;
    await apiFetch(`/team/discussions/${discussionId}/replies`, {
      method: "POST",
      body: JSON.stringify({ body }),
    });
    setReplyDrafts((prev) => ({ ...prev, [discussionId]: "" }));
    await loadTeam();
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Team Collaboration
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Team directory, project discussions with @mentions, and live workspace activity
          </p>
        </div>
        <button
          onClick={() => setNewOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-sky-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:opacity-95"
        >
          <Plus className="h-4 w-4" />
          New Discussion
        </button>
      </div>

      {/* Team Directory */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {members.map((m) => (
          <GlassCard key={m.id} className="p-4">
            <div className="flex items-center gap-3">
              <Avatar name={m.full_name} size="lg" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {m.full_name}
                </p>
                <p className="truncate text-xs text-slate-500">{m.job_title}</p>
                <p className="text-[11px] capitalize text-brand-500">{m.department}</p>
              </div>
            </div>
            <div className="mt-4 flex justify-between border-t border-slate-200/70 pt-3 text-xs dark:border-slate-800">
              <span className="text-slate-500">{m.active_tasks} active</span>
              <span className="font-semibold text-emerald-500">{m.completed_tasks} done</span>
            </div>
          </GlassCard>
        ))}
      </div>

      {/* Discussions + Activity Feed */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-brand-500" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Project Discussions
            </h2>
          </div>

          {discussions.map((d) => (
            <GlassCard key={d.id} className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Avatar name={d.author_name} />
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {d.title}
                    </h3>
                    <p className="text-xs text-slate-400">
                      {d.author_name}
                      {d.project_name ? ` · ${d.project_name}` : ""} ·{" "}
                      {formatRelativeDate(d.created_at)}
                    </p>
                  </div>
                </div>
                {d.is_pinned && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-brand-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-brand-500">
                    <Pin className="h-3 w-3" /> Pinned
                  </span>
                )}
              </div>

              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                {d.body}
              </p>

              {d.replies.length > 0 && (
                <div className="space-y-2 border-l-2 border-brand-500/30 pl-4">
                  {d.replies.map((r) => (
                    <div key={r.id} className="rounded-xl bg-slate-100/70 p-2.5 dark:bg-slate-900/60">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {r.author_name}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {formatRelativeDate(r.created_at)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{r.body}</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-2">
                <input
                  value={replyDrafts[d.id] || ""}
                  onChange={(e) =>
                    setReplyDrafts((prev) => ({ ...prev, [d.id]: e.target.value }))
                  }
                  placeholder="Write a reply (use @name to mention teammates)..."
                  className="flex-1 rounded-xl border border-slate-200 bg-white/80 px-3 py-1.5 text-xs outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900/80"
                />
                <button
                  onClick={() => sendReply(d.id)}
                  className="inline-flex items-center gap-1 rounded-xl bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <Send className="h-3.5 w-3.5" /> Reply
                </button>
              </div>
            </GlassCard>
          ))}
        </div>

        <GlassCard className="h-fit p-6 lg:col-span-5">
          <div className="mb-4 flex items-center gap-2">
            <Activity className="h-4 w-4 text-brand-500" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Live Activity Feed
            </h2>
          </div>
          <div className="space-y-4">
            {activity.map((act) => (
              <div key={act.id} className="flex items-start gap-3">
                <Avatar name={act.actor_name} size="sm" />
                <div>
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

      <Modal
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title="Start Team Discussion"
        subtitle="Use @name to notify specific teammates automatically"
      >
        <form onSubmit={createDiscussion} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Project (Optional)
            </label>
            <select
              value={form.project_id}
              onChange={(e) => setForm({ ...form, project_id: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-900/80"
            >
              <option value="">All Workspace</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.key} — {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Topic *
            </label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Sprint 15 Kickoff Notes"
              className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-900/80"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Message *
            </label>
            <textarea
              required
              rows={4}
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              placeholder="Share updates, blockers, or tag @maya..."
              className="w-full rounded-xl border border-slate-200 bg-white/80 p-3 text-sm outline-none dark:border-slate-700 dark:bg-slate-900/80"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={form.is_pinned}
              onChange={(e) => setForm({ ...form, is_pinned: e.target.checked })}
              className="rounded accent-brand-500"
            />
            Pin this discussion to the top
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setNewOpen(false)}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-5 py-2 text-xs font-semibold text-white"
            >
              <Users className="h-3.5 w-3.5" /> Publish
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
