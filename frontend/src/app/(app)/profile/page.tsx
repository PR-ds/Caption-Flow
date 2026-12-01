"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Save } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { User } from "@/lib/types";
import { Avatar, GlassCard } from "@/components/ui/GlassCard";

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const { setTheme } = useTheme();
  const [form, setForm] = useState({
    full_name: "",
    job_title: "",
    department: "",
    bio: "",
    timezone: "UTC",
    theme_preference: "dark" as "light" | "dark" | "system",
  });
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setForm({
      full_name: user.full_name,
      job_title: user.job_title,
      department: user.department,
      bio: user.bio || "",
      timezone: user.timezone || "UTC",
      theme_preference: user.theme_preference || "dark",
    });
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    try {
      const updated = await apiFetch<User>("/auth/me", {
        method: "PATCH",
        body: JSON.stringify(form),
      });
      setUser(updated);
      if (form.theme_preference === "light" || form.theme_preference === "dark") {
        setTheme(form.theme_preference);
      }
      setSavedMsg("Profile preferences saved.");
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          User Profile
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Manage your personal workspace identity, bio, and appearance preferences
        </p>
      </div>

      <GlassCard className="flex flex-col items-start gap-5 p-6 sm:flex-row sm:items-center">
        <Avatar name={user.full_name} size="lg" />
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">{user.full_name}</h2>
          <p className="text-sm text-slate-500">{user.email}</p>
          <span className="mt-2 inline-block rounded-full bg-brand-500/15 px-3 py-0.5 text-xs font-semibold capitalize text-brand-500">
            {user.role} Account · All Features Enabled
          </span>
        </div>
      </GlassCard>

      <GlassCard className="p-6">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Full Name
              </label>
              <input
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900/80"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Job Title
              </label>
              <input
                value={form.job_title}
                onChange={(e) => setForm({ ...form, job_title: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900/80"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Department
              </label>
              <input
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-900/80"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Timezone
              </label>
              <input
                value={form.timezone}
                onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-900/80"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Theme Preference
              </label>
              <select
                value={form.theme_preference}
                onChange={(e) =>
                  setForm({
                    ...form,
                    theme_preference: e.target.value as "light" | "dark" | "system",
                  })
                }
                className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-900/80"
              >
                <option value="dark">Dark Mode</option>
                <option value="light">Light Mode</option>
                <option value="system">System Default</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Bio
            </label>
            <textarea
              rows={3}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white/80 p-3 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900/80"
            />
          </div>

          {savedMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-500">
              <CheckCircle2 className="h-4 w-4" />
              {savedMsg}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow hover:bg-brand-500 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      </GlassCard>
    </div>
  );
}
