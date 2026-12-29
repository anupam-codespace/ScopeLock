"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, List } from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, parseISO } from "date-fns";
import { projectService } from "@/services";
import { useSession } from "@/providers/app-providers";
import { cn, formatShortDate, getDeadlineMeta } from "@/lib/utils";
import { ProjectStatusBadge, StatusPill } from "@/components/shared/badges";
import { EditorialHeader, EmptyState } from "@/components/shared/common";

export default function DeadlinesPage() {
  const { role } = useSession();
  const [mode, setMode] = React.useState<"agenda" | "month">("agenda");

  const { data: projects = [] } = useQuery({
    queryKey: ["projects", role],
    queryFn: () => projectService.listProjects(role),
  });

  const active = projects
    .filter((p) => p.status !== "archived" && p.status !== "completed" && p.targetDueDate)
    .sort((a, b) => a.targetDueDate.localeCompare(b.targetDueDate));

  const today = new Date();
  const days = eachDayOfInterval({
    start: startOfMonth(today),
    end: endOfMonth(today),
  });
  const startWeekday = startOfMonth(today).getDay();

  return (
    <div className="space-y-6">
      <EditorialHeader
        title="Deadlines & Milestones"
        subtitle="Real target dates across your active projects, shown in your local timezone."
        actions={
          <div className="inline-flex rounded-xl border border-border bg-surface p-1">
            <button
              type="button"
              onClick={() => setMode("agenda")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer",
                mode === "agenda" ? "bg-violet-soft text-violet-hover" : "text-ink-secondary"
              )}
            >
              <List className="h-3.5 w-3.5" /> Agenda
            </button>
            <button
              type="button"
              onClick={() => setMode("month")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer",
                mode === "month" ? "bg-violet-soft text-violet-hover" : "text-ink-secondary"
              )}
            >
              <CalendarDays className="h-3.5 w-3.5" /> Month
            </button>
          </div>
        }
      />

      {active.length === 0 ? (
        <EmptyState
          title="No active deadlines"
          description="You're all clear right now. New project milestones will appear here automatically."
        />
      ) : mode === "agenda" ? (
        <div className="space-y-3">
          {active.map((p) => {
            const meta = getDeadlineMeta(p.targetDueDate);
            return (
              <Link
                key={p.id}
                href={`/projects/${p.id}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)] hover:border-border-strong transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <p className="text-[15px] font-semibold text-ink truncate">{p.title}</p>
                  <p className="text-xs text-ink-muted">
                    {formatShortDate(p.targetDueDate)} · {p.type}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <ProjectStatusBadge status={p.status} />
                  <StatusPill tone={meta.tone}>{meta.label}</StatusPill>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-surface p-4 sm:p-6 shadow-[var(--shadow-card)] overflow-x-auto">
          <p className="text-base font-semibold text-ink mb-4">{format(today, "MMMM yyyy")}</p>
          <div className="grid grid-cols-7 gap-1.5 min-w-[560px]">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="text-[11px] font-semibold text-ink-muted text-center pb-2">
                {d}
              </div>
            ))}
            {Array.from({ length: startWeekday }).map((_, i) => (
              <div key={`pad-${i}`} className="h-24 rounded-xl bg-ivory-soft/50" />
            ))}
            {days.map((day) => {
              const dueHere = active.filter((p) => isSameDay(parseISO(p.targetDueDate), day));
              const isToday = isSameDay(day, today);
              return (
                <div
                  key={day.toISOString()}
                  className={cn(
                    "h-24 rounded-xl border p-2 flex flex-col gap-1 overflow-hidden",
                    isToday ? "border-violet bg-violet-tint/50" : "border-border bg-ivory-soft/30"
                  )}
                >
                  <span
                    className={cn(
                      "text-xs font-semibold tabular-nums",
                      isToday ? "text-violet-solid" : "text-ink-secondary"
                    )}
                  >
                    {format(day, "d")}
                  </span>
                  {dueHere.map((p) => (
                    <Link
                      key={p.id}
                      href={`/projects/${p.id}`}
                      className="truncate rounded-md bg-navy px-1.5 py-0.5 text-[10px] font-medium text-white hover:bg-violet-solid transition-colors"
                    >
                      {p.title}
                    </Link>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
