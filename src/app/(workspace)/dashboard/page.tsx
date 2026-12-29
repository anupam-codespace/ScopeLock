"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  FolderKanban,
  GitCompareArrows,
  Mic,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { projectService } from "@/services";
import { useSession } from "@/providers/app-providers";
import {
  cn,
  formatRelativeTime,
  formatShortDate,
  getDeadlineMeta,
  getGreeting,
} from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AvatarCircle,
  ProjectStatusBadge,
  StatusPill,
} from "@/components/shared/badges";
import {
  ConfirmDialog,
  DashboardSkeleton,
  EmptyState,
  ErrorState,
  MetricCard,
} from "@/components/shared/common";
import { EditorialSpot } from "@/components/brand/scopelock-logo";

type ProjectTab = "all" | "active" | "in_review" | "completed";

export default function DashboardPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const { user, role } = useSession();
  const [tab, setTab] = React.useState<ProjectTab>("all");
  const [archiveId, setArchiveId] = React.useState<string | null>(null);

  const { data: projects = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["projects", role],
    queryFn: () => projectService.listProjects(role),
  });

  const { data: summary } = useQuery({
    queryKey: ["dashboard-summary", role],
    queryFn: () => projectService.getDashboardSummary(role),
  });

  const liveSnapshot = summary ?? {
    pendingBriefs: 0,
    openRevisions: 0,
    deliverablesToReview: 0,
    openChangeCountsByProject: {} as Record<string, number>,
    openChangesTotal: 0,
    pendingApprovals: 0,
    recentActivity: [],
    actionItems: [],
  };

  const archiveMut = useMutation({
    mutationFn: (id: string) => projectService.archiveProject(id),
    onSuccess: () => {
      setArchiveId(null);
      void qc.invalidateQueries({ queryKey: ["projects"] });
      void qc.invalidateQueries({ queryKey: ["dashboard-summary"] });
      toast.success("Project archived. Its complete history remains readable.");
    },
  });

  if (isLoading) return <DashboardSkeleton />;
  if (isError) return <ErrorState onRetry={() => void refetch()} />;

  const nonArchived = projects.filter((p) => p.status !== "archived");
  const activeProjects = nonArchived.filter((p) => p.status !== "completed");
  const completedProjects = nonArchived.filter((p) => p.status === "completed");

  const filteredProjects = nonArchived.filter((p) => {
    if (tab === "active") return !["completed", "in_review", "final_review", "revision_requested"].includes(p.status);
    if (tab === "in_review") return ["in_review", "final_review", "revision_requested", "pending_brief_approval"].includes(p.status);
    if (tab === "completed") return p.status === "completed";
    return true;
  });

  const upcomingDeadlines = [...activeProjects]
    .filter((p) => p.targetDueDate)
    .sort((a, b) => a.targetDueDate.localeCompare(b.targetDueDate))
    .slice(0, 4);

  const firstBriefingProject = projects.find((p) =>
    ["draft", "briefing", "clarification_needed"].includes(p.status)
  );
  const voiceBriefHref = firstBriefingProject
    ? `/projects/${firstBriefingProject.id}/brief/record`
    : role === "pro"
    ? "/projects/new"
    : "/projects";

  const isFirstRun = nonArchived.length === 0;

  return (
    <div className="space-y-6">
      {/* First-run Editorial Hero vs. Compact Returning Header */}
      {isFirstRun ? (
        <section className="rounded-3xl bg-violet-tint border border-[#dcd2fb] p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-3 max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-violet-solid">
              Welcome to ScopeLock
            </p>
            <h1 className="font-serif text-[28px] sm:text-[36px] font-medium text-navy leading-tight">
              {role === "pro"
                ? "Let's bring your next project to life."
                : "Your creative workspace is ready."}
            </h1>
            <p className="text-sm text-ink-secondary leading-relaxed">
              {role === "pro"
                ? "Create your first project, invite a client, and lock a shared brief before work begins."
                : "Once a creative professional invites you, your briefs, deliverables, and approvals will show up right here."}
            </p>
            {role === "pro" && (
              <div className="flex flex-wrap gap-2.5 pt-1">
                <Button asChild size="pill">
                  <Link href="/projects/new">
                    <Plus className="h-4 w-4" />
                    New Project
                  </Link>
                </Button>
                <Button asChild variant="secondary" size="pill">
                  <Link href={voiceBriefHref}>
                    <Mic className="h-4 w-4 text-violet-solid" />
                    Record Voice Brief
                  </Link>
                </Button>
              </div>
            )}
          </div>
          <EditorialSpot motif="welcome" className="hidden md:block shrink-0" />
        </section>
      ) : (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h1 className="font-serif text-[28px] sm:text-[32px] font-medium text-navy tracking-tight leading-tight">
              {getGreeting(user?.name ?? "there")}
            </h1>
            <p className="text-sm text-ink-secondary">
              {liveSnapshot.actionItems.length > 0
                ? `${liveSnapshot.actionItems.length} item${liveSnapshot.actionItems.length === 1 ? "" : "s"} would love your attention today.`
                : "Everything looks calm and on track across your workspace."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button asChild variant="secondary" size="pill">
              <Link href={voiceBriefHref}>
                <Mic className="h-4 w-4 text-violet-solid" />
                Record Voice Brief
              </Link>
            </Button>
            {role === "pro" && (
              <Button asChild size="pill">
                <Link href="/projects/new">
                  <Plus className="h-4 w-4" />
                  New Project
                </Link>
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Live Derived KPI Row (Zero hardcoded numbers, zero fake trend arrows) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {role === "pro" ? (
          <>
            <MetricCard
              label="Total Projects"
              value={nonArchived.length}
              icon={<FolderKanban className="h-5 w-5" />}
              tone="violet"
              href="/projects"
            />
            <MetricCard
              label="Pending Approvals"
              value={liveSnapshot.pendingApprovals}
              icon={<Clock className="h-5 w-5" />}
              tone="warning"
              href="/projects?filter=pending_approval"
              helper={
                liveSnapshot.pendingBriefs > 0
                  ? `${liveSnapshot.pendingBriefs} brief awaiting sign-off`
                  : undefined
              }
            />
            <MetricCard
              label="Open Revisions"
              value={liveSnapshot.openRevisions}
              icon={<RefreshCw className="h-5 w-5" />}
              tone="info"
              href="/projects?filter=in_review"
            />
            <MetricCard
              label="Completed"
              value={completedProjects.length}
              icon={<CheckCircle2 className="h-5 w-5" />}
              tone="success"
              href="/projects?filter=completed"
            />
          </>
        ) : (
          <>
            <MetricCard
              label="Active Projects"
              value={activeProjects.length}
              icon={<FolderKanban className="h-5 w-5" />}
              tone="violet"
              href="/projects"
            />
            <MetricCard
              label="Pending My Approval"
              value={liveSnapshot.pendingApprovals}
              icon={<Clock className="h-5 w-5" />}
              tone="warning"
              href="/projects?filter=pending_approval"
            />
            <MetricCard
              label="Deliverables to Review"
              value={liveSnapshot.deliverablesToReview}
              icon={<RefreshCw className="h-5 w-5" />}
              tone="info"
              href="/projects?filter=in_review"
            />
            <MetricCard
              label="Open Change Requests"
              value={liveSnapshot.openChangesTotal}
              icon={<GitCompareArrows className="h-5 w-5" />}
              tone="success"
              href="/projects?filter=open_changes"
            />
          </>
        )}
      </div>

      {/* Action Required strip when items need attention */}
      {liveSnapshot.actionItems.length > 0 && (
        <section className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
            Waiting on you
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {liveSnapshot.actionItems.slice(0, 4).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#f6dfb5] border-l-4 border-l-warning bg-warning-bg/70 px-4 py-3.5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink truncate">{item.title}</p>
                  <p className="text-xs text-ink-secondary truncate mt-0.5">{item.subtitle}</p>
                </div>
                <Button asChild size="sm" variant="navy">
                  <Link href={item.href}>
                    {item.cta}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Main 2-Column Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column */}
        <div className="lg:col-span-8 space-y-5 min-w-0">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="flex items-center gap-2">
                <FolderKanban className="h-[18px] w-[18px] text-violet-solid" />
                {role === "pro" ? "Your Projects" : "My Projects"}
              </CardTitle>
              <Link
                href="/projects"
                className="text-xs font-semibold text-violet-solid hover:underline inline-flex items-center gap-1"
              >
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Inline filter tabs */}
              <div
                role="tablist"
                aria-label="Filter projects"
                className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 border-b border-border"
              >
                {(
                  [
                    { key: "all", label: "All" },
                    { key: "active", label: "Active" },
                    { key: "in_review", label: "In Review" },
                    { key: "completed", label: "Completed" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.key}
                    onClick={() => setTab(t.key)}
                    className={cn(
                      "px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap transition-colors cursor-pointer",
                      tab === t.key
                        ? "bg-violet-soft text-violet-hover"
                        : "text-ink-secondary hover:text-ink hover:bg-surface-subtle"
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {filteredProjects.length === 0 ? (
                <EmptyState
                  motif={role === "pro" ? "empty_projects" : "empty_invites"}
                  title={
                    tab === "all"
                      ? role === "pro"
                        ? "Your studio is ready"
                        : "No projects joined yet"
                      : "Nothing in this view right now"
                  }
                  description={
                    tab === "all"
                      ? role === "pro"
                        ? "Start a project whenever you're ready and invite your client into a calm, shared brief."
                        : "Open an invitation link from your creative professional to join your first project."
                      : "Switch tabs to see your other projects."
                  }
                  action={
                    role === "pro" && tab === "all" ? (
                      <Button asChild size="sm">
                        <Link href="/projects/new">
                          <Plus className="h-3.5 w-3.5" /> Create first project
                        </Link>
                      </Button>
                    ) : undefined
                  }
                />
              ) : (
                <div className="divide-y divide-border">
                  {filteredProjects.slice(0, 5).map((p) => {
                    const crCount = liveSnapshot.openChangeCountsByProject[p.id] ?? 0;
                    return (
                      <div
                        key={p.id}
                        className="flex flex-col sm:flex-row sm:items-center gap-3 py-3.5 first:pt-1 last:pb-1 group"
                      >
                        <Link
                          href={`/projects/${p.id}`}
                          className="flex items-center gap-3.5 flex-1 min-w-0"
                        >
                          <div
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
                            style={{ backgroundColor: p.coverTone }}
                          >
                            {p.coverInitials}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-ink truncate group-hover:text-violet-solid transition-colors">
                              {p.title}
                            </p>
                            <p className="text-xs text-ink-muted truncate mt-0.5">
                              {role === "pro"
                                ? p.clientName
                                  ? `${p.clientName} · ${p.type}`
                                  : `No client invited yet · ${p.type}`
                                : `${p.ownerProName} · ${p.type}`}
                            </p>
                          </div>
                        </Link>

                        <div className="flex flex-wrap items-center gap-2 sm:justify-end pl-14 sm:pl-0">
                          <ProjectStatusBadge status={p.status} />
                          {crCount > 0 && (
                            <StatusPill tone="warning">
                              {crCount} request{crCount > 1 ? "s" : ""}
                            </StatusPill>
                          )}
                          <span className="text-xs text-ink-muted whitespace-nowrap tabular-nums">
                            {formatShortDate(p.targetDueDate)}
                          </span>
                          {role === "pro" && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <button
                                  type="button"
                                  aria-label={`Actions for ${p.title}`}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-subtle hover:text-ink cursor-pointer"
                                >
                                  <MoreHorizontal className="h-4 w-4" />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => router.push(`/projects/${p.id}`)}>
                                  Open workspace
                                </DropdownMenuItem>
                                {p.activeBaselineLabel && (
                                  <DropdownMenuItem onClick={() => router.push(`/projects/${p.id}/scope`)}>
                                    View locked scope ({p.activeBaselineLabel})
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem destructive onClick={() => setArchiveId(p.id)}>
                                  Archive project
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-[18px] w-[18px] text-violet-solid" />
                Recent Activity
              </CardTitle>
              <Link
                href="/notifications"
                className="text-xs font-semibold text-violet-solid hover:underline inline-flex items-center gap-1"
              >
                Notifications <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>
            <CardContent>
              {liveSnapshot.recentActivity.length === 0 ? (
                <p className="text-sm text-ink-muted py-4">
                  Activity will appear here as briefs, deliverables, and decisions move forward.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {liveSnapshot.recentActivity.map((ev) => (
                    <li key={ev.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                      <AvatarCircle
                        name={ev.actorName}
                        color={ev.actorRole === "pro" ? "#182B4D" : "#6C63FF"}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-ink leading-snug">
                          <span className="font-semibold">{ev.actorName}</span>{" "}
                          <span className="text-ink-secondary">{ev.summary}</span>
                        </p>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-ink-muted">
                          <span className="truncate">{ev.projectTitle}</span>
                          <span>·</span>
                          <span>{formatRelativeTime(ev.createdAt)}</span>
                        </div>
                      </div>
                      {ev.targetHref && (
                        <Link
                          href={ev.targetHref}
                          className="text-xs font-medium text-violet-solid hover:underline shrink-0 pt-0.5"
                        >
                          Open
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Rail */}
        <div className="lg:col-span-4 space-y-5 min-w-0">
          {/* Upcoming Deadlines */}
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="flex items-center gap-2">
                <CalendarClock className="h-[18px] w-[18px] text-violet-solid" />
                Upcoming Deadlines
              </CardTitle>
              <Link href="/deadlines" className="text-xs font-semibold text-violet-solid hover:underline">
                Calendar
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {upcomingDeadlines.length === 0 ? (
                <p className="text-sm text-ink-muted">No active deadlines scheduled yet.</p>
              ) : (
                upcomingDeadlines.map((p) => {
                  const meta = getDeadlineMeta(p.targetDueDate);
                  return (
                    <Link
                      key={p.id}
                      href={`/projects/${p.id}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border bg-ivory-soft p-3 hover:border-border-strong transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink truncate">{p.title}</p>
                        <p className="text-xs text-ink-muted mt-0.5">
                          {formatShortDate(p.targetDueDate)}
                        </p>
                      </div>
                      <StatusPill tone={meta.tone} className="shrink-0 text-[11px]">
                        {meta.label}
                      </StatusPill>
                    </Link>
                  );
                })
              )}
            </CardContent>
          </Card>

          {/* Voice Brief Capture Card (clean editorial, NO chatbot robot!) */}
          <div className="rounded-2xl border border-[#dcd2fb] bg-violet-tint p-5 space-y-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-solid text-white shrink-0">
                <Mic className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-[15px] font-semibold text-ink">Voice Brief Studio</h2>
                <p className="text-[11px] font-medium text-violet-hover">
                  Sarvam Dictate preview
                </p>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
              Easier to talk it through? Record a quick voice note, review every word of the transcript, and structure your brief together.
            </p>
            <div className="flex items-center gap-1 h-7 px-1" aria-hidden="true">
              {[10, 18, 12, 24, 16, 26, 14, 20, 11, 22, 15, 19, 10, 16, 9, 14].map((h, i) => (
                <span
                  key={i}
                  className="w-1 rounded-full bg-violet/45"
                  style={{ height: `${h}px` }}
                />
              ))}
            </div>
            <Button asChild size="sm" className="w-full">
              <Link href={voiceBriefHref}>
                Record a Voice Note
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>

          {/* Quick Actions */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {role === "pro" ? (
                <>
                  <Link
                    href="/projects/new"
                    className="flex items-center justify-between rounded-xl border border-border px-3.5 py-2.5 text-sm font-medium text-ink hover:bg-ivory-soft hover:border-border-strong transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <Plus className="h-4 w-4 text-violet-solid" /> Create a new project
                    </span>
                    <ArrowRight className="h-4 w-4 text-ink-muted" />
                  </Link>
                  <Link
                    href="/clients"
                    className="flex items-center justify-between rounded-xl border border-border px-3.5 py-2.5 text-sm font-medium text-ink hover:bg-ivory-soft hover:border-border-strong transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <Users className="h-4 w-4 text-violet-solid" /> View my clients
                    </span>
                    <ArrowRight className="h-4 w-4 text-ink-muted" />
                  </Link>
                </>
              ) : (
                <Link
                  href="/projects?filter=open_changes"
                  className="flex items-center justify-between rounded-xl border border-border px-3.5 py-2.5 text-sm font-medium text-ink hover:bg-ivory-soft hover:border-border-strong transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <GitCompareArrows className="h-4 w-4 text-violet-solid" /> View change requests
                  </span>
                  <ArrowRight className="h-4 w-4 text-ink-muted" />
                </Link>
              )}
              <Link
                href="/deadlines"
                className="flex items-center justify-between rounded-xl border border-border px-3.5 py-2.5 text-sm font-medium text-ink hover:bg-ivory-soft hover:border-border-strong transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <CalendarClock className="h-4 w-4 text-violet-solid" /> Upcoming milestones
                </span>
                <ArrowRight className="h-4 w-4 text-ink-muted" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(archiveId)}
        onOpenChange={(v) => !v && setArchiveId(null)}
        title="Archive this project?"
        description="Archived projects leave your active dashboard, but every locked baseline, deliverable, and decision stays permanently viewable."
        confirmLabel="Archive project"
        loading={archiveMut.isPending}
        onConfirm={() => archiveId && archiveMut.mutate(archiveId)}
      />
    </div>
  );
}
