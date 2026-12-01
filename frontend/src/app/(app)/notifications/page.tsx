"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AtSign, Bell, CalendarClock, CheckCheck, FolderKanban, Info } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { NotificationItem } from "@/lib/types";
import { EmptyState, GlassCard, cn, formatRelativeDate } from "@/components/ui/GlassCard";

const TYPE_ICONS: Record<string, React.ReactNode> = {
  deadline: <CalendarClock className="h-4 w-4 text-amber-500" />,
  mention: <AtSign className="h-4 w-4 text-brand-500" />,
  project_activity: <FolderKanban className="h-4 w-4 text-emerald-500" />,
  task_update: <Bell className="h-4 w-4 text-sky-500" />,
  system: <Info className="h-4 w-4 text-slate-400" />,
};

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    const res = await apiFetch<{ unread_count: number; notifications: NotificationItem[] }>(
      `/notifications?unread_only=${unreadOnly}`
    );
    setItems(res.notifications);
    setUnreadCount(res.unread_count);
  }, [unreadOnly]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markRead = async (id: string) => {
    await apiFetch(`/notifications/${id}/read`, { method: "PATCH" });
    await loadNotifications();
  };

  const markAllRead = async () => {
    await apiFetch("/notifications/read-all", { method: "POST" });
    await loadNotifications();
  };

  const checkDeadlines = async () => {
    const res = await apiFetch<{ reminders_created: number }>("/notifications/check-deadlines", {
      method: "POST",
    });
    setStatusMsg(
      res.reminders_created > 0
        ? `Generated ${res.reminders_created} new deadline reminder(s).`
        : "All upcoming 48h deadlines already notified."
    );
    await loadNotifications();
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Notifications
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Deadline reminders, task updates, @mentions, and project alerts ({unreadCount} unread)
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={checkDeadlines}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200/50 dark:border-slate-800 dark:text-slate-200"
          >
            <CalendarClock className="h-4 w-4 text-amber-500" />
            Check Upcoming Deadlines
          </button>
          <button
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-500"
          >
            <CheckCheck className="h-4 w-4" />
            Mark All Read
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-brand-500/30 bg-brand-500/10 px-4 py-2.5 text-xs font-medium text-brand-600 dark:text-brand-300">
          {statusMsg}
        </div>
      )}

      <div className="flex gap-2">
        <button
          onClick={() => setUnreadOnly(false)}
          className={cn(
            "rounded-xl px-3.5 py-1.5 text-xs font-semibold",
            !unreadOnly ? "bg-brand-500 text-white" : "glass-panel text-slate-500"
          )}
        >
          All Alerts
        </button>
        <button
          onClick={() => setUnreadOnly(true)}
          className={cn(
            "rounded-xl px-3.5 py-1.5 text-xs font-semibold",
            unreadOnly ? "bg-brand-500 text-white" : "glass-panel text-slate-500"
          )}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="You're all caught up"
          description="No notifications match the current view."
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <GlassCard
              key={n.id}
              className={cn(
                "flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center",
                !n.is_read && "border-brand-500/40 bg-brand-500/5"
              )}
            >
              <div className="flex items-start gap-3.5">
                <div className="mt-0.5 rounded-xl bg-slate-200/70 p-2 dark:bg-slate-800">
                  {TYPE_ICONS[n.type] || TYPE_ICONS.system}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {n.title}
                    </p>
                    {!n.is_read && <span className="h-2 w-2 rounded-full bg-brand-500" />}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{n.message}</p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {formatRelativeDate(n.created_at)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center">
                {n.link && (
                  <Link
                    href={n.link}
                    className="rounded-xl border border-slate-200/80 px-3 py-1.5 text-xs font-medium hover:border-brand-500/40 dark:border-slate-700"
                  >
                    Open
                  </Link>
                )}
                {!n.is_read && (
                  <button
                    onClick={() => markRead(n.id)}
                    className="rounded-xl bg-brand-500/15 px-3 py-1.5 text-xs font-semibold text-brand-600 hover:bg-brand-500/25 dark:text-brand-300"
                  >
                    Mark Read
                  </button>
                )}
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}
