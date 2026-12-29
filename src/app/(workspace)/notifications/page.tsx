"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";
import { notificationService } from "@/services";
import { useSession } from "@/providers/app-providers";
import { cn, formatRelativeTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { EditorialHeader, EmptyState } from "@/components/shared/common";

export default function NotificationsPage() {
  const { role } = useSession();
  const qc = useQueryClient();
  const [filter, setFilter] = React.useState<"all" | "unread" | "approvals" | "revisions" | "deliverables">("all");

  const { data: notifications = [] } = useQuery({
    queryKey: ["notifications", role],
    queryFn: () => notificationService.list(role),
  });

  const markRead = useMutation({
    mutationFn: (id: string) => notificationService.markRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications", role] }),
  });

  const markAll = useMutation({
    mutationFn: () => notificationService.markAllRead(role),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications", role] }),
  });

  const filtered = notifications.filter((n) => {
    if (filter === "unread") return !n.read;
    if (filter === "all") return true;
    return n.category === filter;
  });

  return (
    <div className="max-w-3xl space-y-6">
      <EditorialHeader
        title="Notifications"
        subtitle="Approvals, deliverables, clarifications, and change requests that matter to you."
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => markAll.mutate()}
            disabled={notifications.every((n) => n.read)}
          >
            <CheckCheck className="h-4 w-4" />
            Mark all as read
          </Button>
        }
      />

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {(
          [
            { key: "all", label: "All" },
            { key: "unread", label: "Unread" },
            { key: "approvals", label: "Approvals" },
            { key: "revisions", label: "Revisions & Changes" },
            { key: "deliverables", label: "Deliverables" },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setFilter(t.key)}
            className={cn(
              "px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer transition-colors",
              filter === t.key
                ? "bg-navy text-white"
                : "bg-surface border border-border text-ink-secondary hover:text-ink"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-5 w-5" />}
          title="You're all caught up"
          description="No notifications match this filter right now."
        />
      ) : (
        <div className="rounded-2xl border border-border bg-surface shadow-[var(--shadow-card)] divide-y divide-border">
          {filtered.map((n) => (
            <Link
              key={n.id}
              href={n.targetHref}
              onClick={() => !n.read && markRead.mutate(n.id)}
              className={cn(
                "flex items-start gap-3.5 p-4 sm:p-5 hover:bg-ivory-soft transition-colors",
                !n.read && "bg-violet-tint/55"
              )}
            >
              <span
                className={cn(
                  "mt-1.5 h-2.5 w-2.5 rounded-full shrink-0",
                  !n.read ? "bg-violet-solid" : "bg-border-strong"
                )}
              />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-sm font-semibold text-ink">{n.title}</p>
                <p className="text-sm text-ink-secondary leading-relaxed">{n.body}</p>
                <p className="text-xs text-ink-muted">
                  {n.projectTitle} · {formatRelativeTime(n.createdAt)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
