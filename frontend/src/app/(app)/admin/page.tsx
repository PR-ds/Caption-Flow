"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Activity, FolderKanban, Save, Settings, ShieldAlert, Users } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { ActivityLog, Project, User, UserRole } from "@/lib/types";
import { Avatar, GlassCard, StatusBadge, cn, formatRelativeDate } from "@/components/ui/GlassCard";

interface AdminOverview {
  total_users: number;
  active_users: number;
  total_projects: number;
  total_tasks: number;
  total_documents: number;
  storage_bytes: number;
  ai_generations_count: number;
}

type SettingMap = Record<string, { value: unknown; description?: string }>;

export default function AdminPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<"users" | "projects" | "activity" | "settings">("users");
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [settings, setSettings] = useState<SettingMap>({});
  const [workspaceName, setWorkspaceName] = useState("Project Flow Enterprise");
  const [aiEnabled, setAiEnabled] = useState(true);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const loadAdmin = useCallback(async () => {
    if (!user || user.role !== "admin") return;
    const [ov, usrList, projList, logList, sysSettings] = await Promise.all([
      apiFetch<AdminOverview>("/admin/overview"),
      apiFetch<User[]>("/admin/users"),
      apiFetch<Project[]>("/projects"),
      apiFetch<ActivityLog[]>("/admin/activity"),
      apiFetch<SettingMap>("/admin/settings"),
    ]);
    setOverview(ov);
    setUsers(usrList);
    setProjects(projList);
    setLogs(logList);
    setSettings(sysSettings);
    if (typeof sysSettings.workspace_name?.value === "string") {
      setWorkspaceName(sysSettings.workspace_name.value);
    }
    if (typeof sysSettings.ai_assistant_enabled?.value === "boolean") {
      setAiEnabled(sysSettings.ai_assistant_enabled.value);
    }
  }, [user]);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  if (user && user.role !== "admin") {
    return (
      <GlassCard className="mx-auto max-w-lg p-8 text-center">
        <ShieldAlert className="mx-auto mb-3 h-8 w-8 text-amber-500" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Administrator Role Required
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Sign in with an administrator account (such as admin@projectflow.ai) to manage users and system settings.
        </p>
      </GlassCard>
    );
  }

  const updateUser = async (uid: string, patch: { role?: UserRole; is_active?: boolean }) => {
    await apiFetch(`/admin/users/${uid}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
    await loadAdmin();
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/admin/settings", {
      method: "PATCH",
      body: JSON.stringify({
        settings: {
          workspace_name: workspaceName,
          ai_assistant_enabled: aiEnabled,
        },
      }),
    });
    setSavedMsg("System settings updated.");
    await loadAdmin();
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Admin Panel
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          User management, project oversight, workspace activity monitoring, and system settings
        </p>
      </div>

      {overview && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <GlassCard className="p-4">
            <p className="text-xs text-slate-400">Users (Active / Total)</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              {overview.active_users} / {overview.total_users}
            </p>
          </GlassCard>
          <GlassCard className="p-4">
            <p className="text-xs text-slate-400">Projects / Tasks</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              {overview.total_projects} / {overview.total_tasks}
            </p>
          </GlassCard>
          <GlassCard className="p-4">
            <p className="text-xs text-slate-400">Documents Stored</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              {overview.total_documents}
            </p>
          </GlassCard>
          <GlassCard className="p-4">
            <p className="text-xs text-slate-400">AI Copilot Runs</p>
            <p className="mt-1 text-2xl font-bold text-brand-500">
              {overview.ai_generations_count}
            </p>
          </GlassCard>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "users", label: "Users", icon: Users },
          { id: "projects", label: "Projects", icon: FolderKanban },
          { id: "activity", label: "Activity Monitor", icon: Activity },
          { id: "settings", label: "System Settings", icon: Settings },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition",
                tab === t.id
                  ? "bg-brand-600 text-white shadow"
                  : "glass-panel text-slate-600 dark:text-slate-300"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === "users" && (
        <GlassCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200/70 bg-slate-50/70 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-900/60">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={u.full_name} size="sm" />
                        <div>
                          <p className="font-medium text-slate-900 dark:text-white">{u.full_name}</p>
                          <p className="text-xs text-slate-400">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{u.department}</td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        onChange={(e) => updateUser(u.id, { role: e.target.value as UserRole })}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
                      >
                        <option value="admin">Admin</option>
                        <option value="manager">Manager</option>
                        <option value="member">Member</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        disabled={u.id === user?.id}
                        onClick={() => updateUser(u.id, { is_active: !u.is_active })}
                        className={cn(
                          "rounded-full px-3 py-1 text-xs font-semibold disabled:opacity-50",
                          u.is_active
                            ? "bg-emerald-500/15 text-emerald-500"
                            : "bg-rose-500/15 text-rose-500"
                        )}
                      >
                        {u.is_active ? "Active" : "Deactivated"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {tab === "projects" && (
        <GlassCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200/70 bg-slate-50/70 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-900/60">
                <tr>
                  <th className="px-4 py-3">Key</th>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Owner</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Progress</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800">
                {projects.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 text-xs font-bold text-brand-500">{p.key}</td>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{p.name}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{p.owner_name}</td>
                    <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                    <td className="px-4 py-3 text-xs font-semibold">{p.progress}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {tab === "activity" && (
        <GlassCard className="p-5 space-y-3">
          {logs.map((log) => (
            <div
              key={log.id}
              className="flex items-center justify-between gap-4 border-b border-slate-200/50 pb-3 text-xs last:border-0 dark:border-slate-800"
            >
              <div>
                <span className="font-semibold text-slate-900 dark:text-white">{log.actor_name}</span>{" "}
                <span className="text-slate-600 dark:text-slate-300">{log.summary}</span>
              </div>
              <span className="shrink-0 text-slate-400">{formatRelativeDate(log.created_at)}</span>
            </div>
          ))}
        </GlassCard>
      )}

      {tab === "settings" && (
        <GlassCard className="max-w-xl p-6">
          <form onSubmit={saveSettings} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Workspace Name
              </label>
              <input
                value={workspaceName}
                onChange={(e) => setWorkspaceName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-900/80"
              />
            </div>

            <label className="flex items-center justify-between rounded-xl border border-slate-200/80 p-3.5 text-sm dark:border-slate-800">
              <div>
                <p className="font-medium text-slate-900 dark:text-white">Enable AI Copilot</p>
                <p className="text-xs text-slate-400">
                  {settings.ai_assistant_enabled?.description || "All AI planning & summary workflows"}
                </p>
              </div>
              <input
                type="checkbox"
                checked={aiEnabled}
                onChange={(e) => setAiEnabled(e.target.checked)}
                className="h-4 w-4 accent-brand-500"
              />
            </label>

            {savedMsg && (
              <p className="text-xs font-medium text-emerald-500">{savedMsg}</p>
            )}

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white"
            >
              <Save className="h-3.5 w-3.5" /> Save Settings
            </button>
          </form>
        </GlassCard>
      )}
    </div>
  );
}
