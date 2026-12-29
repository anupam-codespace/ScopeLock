"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Grid, List, Plus, Search } from "lucide-react";
import { projectService } from "@/services";
import { useSession } from "@/providers/app-providers";
import { cn, formatShortDate, getDeadlineMeta } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/controls";
import { ProjectStatusBadge, StatusPill } from "@/components/shared/badges";
import { EditorialHeader, EmptyState, ErrorState } from "@/components/shared/common";

export default function ProjectsDirectoryPage() {
  return (
    <React.Suspense fallback={<div className="h-64 rounded-2xl bg-surface animate-pulse" />}>
      <ProjectsDirectoryInner />
    </React.Suspense>
  );
}

function ProjectsDirectoryInner() {
  const searchParams = useSearchParams();
  const { role } = useSession();

  const [query, setQuery] = React.useState(searchParams.get("q") ?? "");
  const [filter, setFilter] = React.useState(searchParams.get("filter") ?? "all");
  const [sortBy, setSortBy] = React.useState<"updated" | "due" | "title">("updated");
  const [view, setView] = React.useState<"list" | "grid">("list");

  const { data: projects = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["projects", role],
    queryFn: () => projectService.listProjects(role),
  });

  const { data: openChangeIds = [] } = useQuery({
    queryKey: ["open-change-project-ids", role],
    queryFn: () => projectService.getOpenChangeProjectIds(role),
  });

  const openChangeProjectIds = React.useMemo(
    () => new Set(openChangeIds),
    [openChangeIds]
  );

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects
      .filter((p) => {
        if (filter === "archived") return p.status === "archived";
        if (p.status === "archived" && filter !== "all_including_archived") return false;
        if (filter === "pending_approval") return p.status === "pending_brief_approval" || p.status === "final_review";
        if (filter === "in_review") return ["in_review", "revision_requested", "final_review"].includes(p.status);
        if (filter === "completed") return p.status === "completed";
        if (filter === "open_changes") return openChangeProjectIds.has(p.id);
        if (filter === "needs_action") {
          return ["pending_brief_approval", "in_review", "final_review", "clarification_needed"].includes(p.status) || openChangeProjectIds.has(p.id);
        }
        return true;
      })
      .filter(
        (p) =>
          !q ||
          p.title.toLowerCase().includes(q) ||
          (p.clientName ?? "").toLowerCase().includes(q) ||
          p.type.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        if (sortBy === "due") return (a.targetDueDate || "9999").localeCompare(b.targetDueDate || "9999");
        if (sortBy === "title") return a.title.localeCompare(b.title);
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [projects, query, filter, sortBy, openChangeProjectIds]);

  return (
    <div className="space-y-6">
      <EditorialHeader
        title={role === "pro" ? "Projects" : "My Projects"}
        subtitle={
          role === "pro"
            ? "Every active brief, revision round, and completed archive in one calm view."
            : "Projects you've joined, with quick links to anything needing your review."
        }
        actions={
          role === "pro" ? (
            <Button asChild size="pill">
              <Link href="/projects/new">
                <Plus className="h-4 w-4" />
                New Project
              </Link>
            </Button>
          ) : undefined
        }
      />

      {/* Filter Toolbar */}
      <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, client, or type..."
              className="pl-10 h-10"
            />
          </div>
          <NativeSelect
            aria-label="Filter by status"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="h-10 sm:w-48"
          >
            <option value="all">All active &amp; completed</option>
            <option value="needs_action">Needs action</option>
            <option value="pending_approval">Pending approval</option>
            <option value="in_review">In review / revisions</option>
            <option value="open_changes">Open change requests</option>
            <option value="completed">Completed</option>
            <option value="archived">Archived</option>
          </NativeSelect>
          <NativeSelect
            aria-label="Sort projects"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "updated" | "due" | "title")}
            className="h-10 sm:w-44"
          >
            <option value="updated">Recently updated</option>
            <option value="due">Closest deadline</option>
            <option value="title">Title (A–Z)</option>
          </NativeSelect>
        </div>

        <div className="inline-flex rounded-xl border border-border bg-surface p-1 self-start">
          <button
            type="button"
            aria-label="List view"
            onClick={() => setView("list")}
            className={cn(
              "inline-flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer transition-colors",
              view === "list" ? "bg-violet-soft text-violet-solid" : "text-ink-muted hover:text-ink"
            )}
          >
            <List className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Grid view"
            onClick={() => setView("grid")}
            className={cn(
              "inline-flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer transition-colors",
              view === "grid" ? "bg-violet-soft text-violet-solid" : "text-ink-muted hover:text-ink"
            )}
          >
            <Grid className="h-4 w-4" />
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="h-64 rounded-2xl border border-border bg-surface animate-pulse" />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          motif={role === "pro" ? "empty_projects" : "empty_invites"}
          title="No matching projects"
          description="Try clearing your search or switching the status filter."
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setQuery("");
                setFilter("all");
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : view === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((p) => {
            const deadline = getDeadlineMeta(p.targetDueDate);
            return (
              <Link
                key={p.id}
                href={`/projects/${p.id}`}
                className="group rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)] hover:border-border-strong transition-all flex flex-col gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-sm font-bold text-white shrink-0"
                    style={{ backgroundColor: p.coverTone }}
                  >
                    {p.coverInitials}
                  </div>
                  <ProjectStatusBadge status={p.status} />
                </div>
                <div className="space-y-1 flex-1">
                  <h2 className="text-[15px] font-semibold text-ink group-hover:text-violet-solid transition-colors">
                    {p.title}
                  </h2>
                  <p className="text-xs text-ink-muted">
                    {role === "pro" ? p.clientName ?? "No client invited" : p.ownerProName} · {p.type}
                  </p>
                  <p className="text-xs text-ink-secondary line-clamp-2 pt-1">{p.description}</p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-border text-xs">
                  <span className="text-ink-muted tabular-nums">{formatShortDate(p.targetDueDate)}</span>
                  {p.status !== "completed" && p.status !== "archived" ? (
                    <StatusPill tone={deadline.tone} className="text-[11px]">{deadline.label}</StatusPill>
                  ) : (
                    <span className="font-medium text-violet-solid inline-flex items-center gap-1">
                      Open <ArrowRight className="h-3 w-3" />
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-surface shadow-[var(--shadow-card)] divide-y divide-border">
          {filtered.map((p) => {
            const hasCR = openChangeProjectIds.has(p.id);
            return (
              <Link
                key={p.id}
                href={`/projects/${p.id}`}
                className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 sm:px-5 hover:bg-ivory-soft transition-colors"
              >
                <div className="flex items-center gap-3.5 flex-1 min-w-0">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
                    style={{ backgroundColor: p.coverTone }}
                  >
                    {p.coverInitials}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink truncate">{p.title}</p>
                    <p className="text-xs text-ink-muted truncate mt-0.5">
                      {role === "pro" ? p.clientName ?? "Awaiting client invite" : p.ownerProName} · {p.type}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pl-14 sm:pl-0">
                  {p.activeBaselineLabel && (
                    <span className="font-mono text-[11px] font-semibold text-success-ink bg-success-bg px-2 py-0.5 rounded-full">
                      {p.activeBaselineLabel}
                    </span>
                  )}
                  <ProjectStatusBadge status={p.status} />
                  {hasCR && <StatusPill tone="warning">Change Request</StatusPill>}
                  <span className="text-xs text-ink-muted tabular-nums min-w-[90px] sm:text-right">
                    {formatShortDate(p.targetDueDate)}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
