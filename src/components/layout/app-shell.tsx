"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeftRight,
  Bell,
  CalendarClock,
  CheckCircle2,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Users,
  X,
} from "lucide-react";
import { cn, formatRelativeTime } from "@/lib/utils";
import { useSession } from "@/providers/app-providers";
import { IS_MOCK_MODE, notificationService, projectService } from "@/services";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { ScopeLockLogo } from "@/components/brand/scopelock-logo";
import { AvatarCircle } from "@/components/shared/badges";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/controls";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPrefix?: string;
  badge?: number;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const qc = useQueryClient();
  const { user, role, switchRole, resetDemoData } = useSession();

  const [mobileDrawerOpen, setMobileDrawerOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [searchFocused, setSearchFocused] = React.useState(false);

  const { data: notifications = [] } = useQuery({
    queryKey: ["notifications", role],
    queryFn: () => notificationService.list(role),
  });

  const { data: projects = [] } = useQuery({
    queryKey: ["projects", role],
    queryFn: () => projectService.listProjects(role),
  });

  const markRead = useMutation({
    mutationFn: (id: string) => notificationService.markRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications", role] }),
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  const navItems: NavItem[] = React.useMemo(() => {
    if (role === "client") {
      return [
        { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
        { label: "My Projects", href: "/projects", icon: FolderKanban },
        { label: "Action Needed", href: "/projects?filter=needs_action", icon: CheckCircle2 },
        { label: "Deadlines", href: "/deadlines", icon: CalendarClock },
        { label: "Notifications", href: "/notifications", icon: Bell, badge: unreadCount },
        { label: "Settings", href: "/settings", icon: Settings },
      ];
    }
    return [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { label: "Projects", href: "/projects", icon: FolderKanban },
      { label: "Clients", href: "/clients", icon: Users },
      { label: "Deadlines", href: "/deadlines", icon: CalendarClock },
      { label: "Notifications", href: "/notifications", icon: Bell, badge: unreadCount },
      { label: "Settings", href: "/settings", icon: Settings },
    ];
  }, [role, unreadCount]);

  const mobileTabs = React.useMemo(() => {
    if (role === "client") {
      return [
        { label: "Home", href: "/dashboard", icon: LayoutDashboard },
        { label: "Projects", href: "/projects", icon: FolderKanban },
        { label: "Dates", href: "/deadlines", icon: CalendarClock },
        { label: "Alerts", href: "/notifications", icon: Bell, badge: unreadCount },
      ];
    }
    return [
      { label: "Home", href: "/dashboard", icon: LayoutDashboard },
      { label: "Projects", href: "/projects", icon: FolderKanban },
      { label: "Clients", href: "/clients", icon: Users },
      { label: "Alerts", href: "/notifications", icon: Bell, badge: unreadCount },
    ];
  }, [role, unreadCount]);

  const isActive = (href: string) => {
    const clean = href.split("?")[0] ?? href;
    if (clean === "/dashboard") return pathname === "/dashboard";
    if (href.includes("filter=needs_action")) return false;
    return pathname === clean || pathname.startsWith(`${clean}/`);
  };

  const hideBottomNav =
    pathname.includes("/brief/record") || pathname.includes("/brief/approve");

  const searchResults = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return projects
      .filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          (p.clientName ?? "").toLowerCase().includes(q) ||
          p.type.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [projects, searchQuery]);

  const ctaHref = role === "pro" ? "/projects/new" : "/projects?filter=needs_action";
  const ctaLabel = role === "pro" ? "New Project" : "Review Actions";

  const sidebarContent = (
    <div className="flex h-full flex-col bg-navy text-white">
      <div className="flex items-center justify-between px-5 pt-6 pb-5">
        <Link href="/dashboard" className="dark-focus rounded-lg" onClick={() => setMobileDrawerOpen(false)}>
          <ScopeLockLogo tone="dark" showTagline />
        </Link>
        <button
          type="button"
          aria-label="Close navigation"
          className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg text-navy-muted hover:bg-navy-surface hover:text-white cursor-pointer"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Primary navigation" className="flex-1 px-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileDrawerOpen(false)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "dark-focus flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors duration-150",
                active
                  ? "bg-violet-solid text-white shadow-sm"
                  : "text-navy-muted hover:bg-navy-surface hover:text-white"
              )}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badge === "number" && item.badge > 0 && (
                <span className="ml-2 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-danger px-1.5 text-[11px] font-semibold text-white tabular-nums">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom contextual CTA card */}
      <div className="px-3 pb-3">
        <div className="rounded-2xl border border-navy-border bg-navy-surface p-4 space-y-2.5">
          <p className="text-xs font-medium text-white leading-snug">
            {role === "pro"
              ? "Ready to kick off something new?"
              : "See what's waiting for your sign-off."}
          </p>
          <p className="text-[11px] text-navy-muted leading-relaxed">
            {role === "pro"
              ? "Create a project, invite your client, and lock a shared brief."
              : "Review drafts, deliverables, and change decisions in one place."}
          </p>
          <Button asChild size="sm" className="w-full">
            <Link href={ctaHref} onClick={() => setMobileDrawerOpen(false)}>
              {role === "pro" && <Plus className="h-3.5 w-3.5" />}
              {ctaLabel}
            </Link>
          </Button>
        </div>
      </div>

      {/* Profile Footer */}
      <div className="border-t border-navy-border px-3 py-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="dark-focus flex w-full items-center gap-2.5 rounded-xl p-2 text-left hover:bg-navy-surface transition-colors cursor-pointer"
            >
              <AvatarCircle
                name={user?.name ?? "User"}
                color={user?.avatarColor ?? "#6C63FF"}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">{user?.name ?? "Loading..."}</p>
                <p className="truncate text-[11px] text-navy-muted">
                  {role === "pro" ? "Creative Professional" : "Client"}
                </p>
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="top" className="w-60">
            {IS_MOCK_MODE && (
              <>
                <DropdownMenuLabel>Demo Perspective</DropdownMenuLabel>
                <DropdownMenuItem onClick={() => void switchRole(role === "pro" ? "client" : "pro")}>
                  <ArrowLeftRight className="h-4 w-4 text-violet-solid" />
                  Switch to {role === "pro" ? "Client View" : "Professional View"}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={resetDemoData}>
                  <RotateCcw className="h-4 w-4 text-ink-muted" />
                  Reset Demo Data
                </DropdownMenuItem>
                <DropdownMenuSeparator />
              </>
            )}
            <DropdownMenuItem onClick={() => router.push("/settings")}>
              <Settings className="h-4 w-4 text-ink-muted" />
              Account Settings
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={async () => {
                if (!IS_MOCK_MODE) {
                  const supabase = createSupabaseBrowserClient();
                  await supabase.auth.signOut();
                }
                router.push("/auth/sign-in");
              }}
            >
              <LogOut className="h-4 w-4 text-ink-muted" />
              Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh flex bg-ivory text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-lg focus:bg-navy focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to main content
      </a>

      {/* Desktop Fixed Sidebar */}
      <aside className="no-print hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[240px]">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-navy/50 backdrop-blur-[2px]"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative w-[272px] max-w-[85vw] h-full shadow-2xl">{sidebarContent}</div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[240px]">
        {/* Transparent Demo / Mock Mode Strip (hidden in live Supabase mode) */}
        {IS_MOCK_MODE && (
          <div className="no-print bg-violet-tint border-b border-border/80 px-4 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-ink-secondary">
            <p className="flex items-center gap-2 min-w-0">
              <span className="inline-block h-2 w-2 rounded-full bg-violet shrink-0" />
              <span className="truncate">
                <strong>Local Preview Mode</strong> — Mock data &amp; live Sarvam AI routes.
              </span>
            </p>
            <button
              type="button"
              onClick={() => void switchRole(role === "pro" ? "client" : "pro")}
              className="inline-flex items-center gap-1 font-semibold text-violet-solid hover:text-violet-hover cursor-pointer whitespace-nowrap"
            >
              <ArrowLeftRight className="h-3 w-3" />
              Viewing as {role === "pro" ? "Pro" : "Client"} · Switch
            </button>
          </div>
        )}

        {/* Sticky Top Bar */}
        <header className="no-print sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-ivory/95 backdrop-blur-sm px-4 sm:px-6 lg:px-7">
          <button
            type="button"
            aria-label="Open menu"
            className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl text-ink hover:bg-surface-subtle cursor-pointer shrink-0"
            onClick={() => setMobileDrawerOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link href="/dashboard" className="lg:hidden shrink-0">
            <ScopeLockLogo compact />
          </Link>

          {/* Search */}
          <div className="relative flex-1 max-w-md min-w-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (searchQuery.trim()) {
                  router.push(`/projects?q=${encodeURIComponent(searchQuery.trim())}`);
                  setSearchFocused(false);
                }
              }}
            >
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 160)}
                placeholder={role === "pro" ? "Search projects, clients..." : "Search your projects..."}
                aria-label="Search projects"
                className="h-10 w-full rounded-full border border-border bg-surface pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted shadow-xs transition-colors hover:border-border-strong focus:border-violet focus:outline-none"
              />
            </form>
            {searchFocused && searchQuery.trim().length > 0 && (
              <div className="absolute left-0 right-0 top-12 z-40 rounded-2xl border border-border bg-surface p-2 shadow-[var(--shadow-popover)]">
                {searchResults.length === 0 ? (
                  <p className="px-3 py-3 text-xs text-ink-muted">
                    No matching projects found for &ldquo;{searchQuery}&rdquo;.
                  </p>
                ) : (
                  searchResults.map((p) => (
                    <Link
                      key={p.id}
                      href={`/projects/${p.id}`}
                      className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm hover:bg-surface-subtle transition-colors"
                    >
                      <span className="truncate font-medium text-ink">{p.title}</span>
                      <span className="shrink-0 text-xs text-ink-muted">{p.type}</span>
                    </Link>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="ml-auto flex items-center gap-2 shrink-0">
            {/* Notifications Popover */}
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label={`Notifications (${unreadCount} unread)`}
                  className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-ink-secondary hover:text-ink hover:border-border-strong transition-colors cursor-pointer"
                >
                  <Bell className="h-[18px] w-[18px]" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white ring-2 ring-ivory tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>
              </PopoverTrigger>
              <PopoverContent>
                <div className="flex items-center justify-between px-2 pb-2 border-b border-border">
                  <span className="text-sm font-semibold text-ink">Notifications</span>
                  <Link href="/notifications" className="text-xs font-medium text-violet-solid hover:underline">
                    View all
                  </Link>
                </div>
                <div className="mt-1.5 space-y-1 max-h-72 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="py-6 text-center text-xs text-ink-muted">You&rsquo;re all caught up.</p>
                  ) : (
                    notifications.slice(0, 5).map((n) => (
                      <Link
                        key={n.id}
                        href={n.targetHref}
                        onClick={() => {
                          if (!n.read) markRead.mutate(n.id);
                        }}
                        className={cn(
                          "block rounded-xl p-2.5 text-left transition-colors hover:bg-surface-subtle",
                          !n.read && "bg-violet-tint/70"
                        )}
                      >
                        <p className="text-xs font-semibold text-ink line-clamp-1">{n.title}</p>
                        <p className="text-[11px] text-ink-secondary line-clamp-2 mt-0.5">{n.body}</p>
                        <p className="text-[10px] text-ink-muted mt-1">{formatRelativeTime(n.createdAt)}</p>
                      </Link>
                    ))
                  )}
                </div>
              </PopoverContent>
            </Popover>

            <Link
              href="/settings"
              aria-label="Account settings"
              className="hidden sm:inline-flex rounded-full focus-visible:outline-2 focus-visible:outline-violet"
            >
              <AvatarCircle
                name={user?.name ?? "User"}
                color={user?.avatarColor ?? "#182B4D"}
                size="md"
              />
            </Link>
          </div>
        </header>

        {/* Main Workspace Content */}
        <main
          id="main-content"
          className={cn(
            "flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-7 py-6 sm:py-7 min-w-0",
            !hideBottomNav && "pb-24 lg:pb-10"
          )}
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      {!hideBottomNav && (
        <nav
          aria-label="Mobile navigation"
          className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-border bg-surface/98 backdrop-blur-sm pb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid grid-cols-4 h-16">
            {mobileTabs.map((tab) => {
              const active = isActive(tab.href);
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors",
                    active ? "text-violet-solid" : "text-ink-muted hover:text-ink"
                  )}
                >
                  <span className="relative">
                    <Icon className="h-5 w-5" />
                    {typeof tab.badge === "number" && tab.badge > 0 && (
                      <span className="absolute -right-2 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-danger px-1 text-[9px] font-bold text-white">
                        {tab.badge}
                      </span>
                    )}
                  </span>
                  <span>{tab.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
