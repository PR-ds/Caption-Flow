"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  CheckSquare,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  User as UserIcon,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { apiFetch } from "@/lib/api";
import { Avatar, cn } from "@/components/ui/GlassCard";
import { CommandPalette } from "@/components/search/CommandPalette";
import { AIAssistantDrawer } from "@/components/ai/AIAssistantDrawer";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/documents", label: "Documents", icon: FileText },
  { href: "/team", label: "Team", icon: Users },
  { href: "/notifications", label: "Notifications", icon: Bell },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!user) return;
    apiFetch<{ unread_count: number }>("/notifications")
      .then((res) => setUnreadCount(res.unread_count))
      .catch(() => {});
  }, [user, pathname]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center ambient-mesh">
        <div className="glass-panel rounded-2xl px-6 py-4 text-sm font-medium text-slate-500">
          Loading Project Flow workspace...
        </div>
      </div>
    );
  }

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <Link href="/dashboard" className="flex items-center gap-2.5 px-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-sky-500 font-bold text-white shadow-md">
            PF
          </div>
          <div>
            <span className="block text-base font-bold tracking-tight text-slate-900 dark:text-white">
              Project Flow
            </span>
            <span className="block text-[11px] font-medium text-slate-400">
              AI Workspace
            </span>
          </div>
        </Link>

        <button
          onClick={() => setSearchOpen(true)}
          className="flex w-full items-center justify-between rounded-xl border border-slate-200/80 bg-white/60 px-3 py-2 text-xs text-slate-500 transition hover:border-brand-500/40 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5" />
            Quick Search
          </span>
          <kbd className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-semibold dark:bg-slate-800">
            ⌘K
          </kbd>
        </button>

        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition",
                  active
                    ? "bg-brand-500/15 text-brand-600 dark:text-brand-400"
                    : "text-slate-600 hover:bg-slate-200/50 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-200"
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.href === "/notifications" && unreadCount > 0 && (
                  <span className="rounded-full bg-brand-500 px-2 py-0.5 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-1 border-t border-slate-200/70 pt-4 dark:border-slate-800">
        {user.role === "admin" && (
          <Link
            href="/admin"
            onClick={() => setMobileOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
              pathname === "/admin"
                ? "bg-brand-500/15 text-brand-600 dark:text-brand-400"
                : "text-slate-600 hover:bg-slate-200/50 dark:text-slate-400 dark:hover:bg-slate-800/60"
            )}
          >
            <ShieldCheck className="h-4 w-4" />
            Admin Panel
          </Link>
        )}
        <Link
          href="/profile"
          onClick={() => setMobileOpen(false)}
          className={cn(
            "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
            pathname === "/profile"
              ? "bg-brand-500/15 text-brand-600 dark:text-brand-400"
              : "text-slate-600 hover:bg-slate-200/50 dark:text-slate-400 dark:hover:bg-slate-800/60"
          )}
        >
          <UserIcon className="h-4 w-4" />
          Profile
        </Link>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-500 transition hover:bg-rose-500/10"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen ambient-mesh">
      {/* Desktop Sidebar */}
      <aside className="glass-panel fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200/70 dark:border-slate-800 lg:block">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="glass-panel relative z-50 w-72 border-r border-slate-200/70 dark:border-slate-800">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-400"
            >
              <X className="h-5 w-5" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="lg:pl-64">
        <header className="glass-panel sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/70 px-4 dark:border-slate-800 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-xl p-2 text-slate-500 hover:bg-slate-200/60 dark:hover:bg-slate-800 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              onClick={() => setSearchOpen(true)}
              className="hidden items-center gap-2 rounded-xl border border-slate-200/80 bg-white/60 px-3 py-1.5 text-xs text-slate-500 transition hover:border-brand-500/40 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400 sm:flex"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Search projects, tasks, docs...</span>
              <kbd className="ml-4 rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] dark:bg-slate-800">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setAiOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-600 to-sky-500 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-95"
            >
              <Sparkles className="h-3.5 w-3.5" />
              AI Assistant
            </button>

            <button
              onClick={toggleTheme}
              aria-label="Toggle color mode"
              className="rounded-xl border border-slate-200/80 p-2 text-slate-600 transition hover:bg-slate-200/60 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <Link
              href="/notifications"
              className="relative rounded-xl border border-slate-200/80 p-2 text-slate-600 transition hover:bg-slate-200/60 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </Link>

            <Link href="/profile" className="flex items-center gap-2 pl-1">
              <Avatar name={user.full_name} size="md" />
              <div className="hidden text-left md:block">
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  {user.full_name}
                </p>
                <p className="text-[11px] capitalize text-slate-400">{user.role}</p>
              </div>
            </Link>
          </div>
        </header>

        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
      <AIAssistantDrawer open={aiOpen} onClose={() => setAiOpen(false)} />
    </div>
  );
}
