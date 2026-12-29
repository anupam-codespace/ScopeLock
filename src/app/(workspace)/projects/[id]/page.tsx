"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  GitCompareArrows,
  Mail,
  MessageSquareText,
  Package,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { projectService } from "@/services";
import { useSession } from "@/providers/app-providers";
import { PROJECT_STATUS_META } from "@/lib/constants";
import { cn, formatRelativeTime, formatShortDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AvatarCircle,
  ChangeStatusBadge,
  DeliverableStatusBadge,
  StatusPill,
} from "@/components/shared/badges";
import { NextStepBanner, RevisionRoundMeter } from "@/components/shared/common";
import { InviteClientDialog } from "@/components/workflow/invite-client-dialog";

const PHASES = ["Setup", "Brief & Lock", "Delivery", "Review", "Completed"];

export default function ProjectOverviewPage() {
  const { id } = useParams<{ id: string }>();
  const { role } = useSession();
  const qc = useQueryClient();
  const [inviteOpen, setInviteOpen] = React.useState(false);

  const { data: ws } = useQuery({
    queryKey: ["workspace", id],
    queryFn: () => projectService.getWorkspace(id),
  });

  const revokeMut = useMutation({
    mutationFn: (invId: string) => projectService.revokeInvitation(invId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
      toast.info("Pending invitation revoked.");
    },
  });

  if (!ws) return null;

  const { project, invitations, deliverables, feedback, changeRequests, clarifications, auditEvents } = ws;
  const activePhase = PROJECT_STATUS_META[project.status].phase;
  const pendingInvite = invitations.find((i) => i.status === "pending");
  const openClarifications = clarifications.filter((c) => c.status === "open").length;
  const roundsUsed = feedback.filter((f) => f.kind === "included_revision").length;
  const correctionsCount = feedback.filter((f) => f.kind === "correction").length;
  const openCRs = changeRequests.filter(
    (c) => !["approved_included", "amendment_locked", "declined"].includes(c.status)
  );

  // Choose calm next-step banner
  let nextBanner = {
    title: "Everything is moving smoothly",
    description: "Check deliverables, review dates, or share updates anytime.",
    ctaLabel: "Open Deliverables",
    ctaHref: `/projects/${id}/deliverables`,
    tone: "violet" as "violet" | "success" | "warning",
  };
  if (project.status === "completed") {
    nextBanner = {
      title: "That's a wrap — project completed",
      description: "Final delivery was accepted. Your complete baseline and history stay saved here.",
      ctaLabel: "Open Summary",
      ctaHref: `/projects/${id}/summary`,
      tone: "success",
    };
  } else if (project.status === "final_review") {
    nextBanner = {
      title: role === "client" ? "Final delivery is ready for your sign-off" : "Waiting on client final acceptance",
      description: "Review the complete checklist against your locked baseline.",
      ctaLabel: "Open Final Delivery",
      ctaHref: `/projects/${id}/delivery`,
      tone: "warning",
    };
  } else if (project.status === "pending_brief_approval") {
    nextBanner = {
      title: "Brief is ready for dual-party approval",
      description: "Once both sides approve the exact same version, it locks as Baseline v1.0.",
      ctaLabel: "Review & Approve",
      ctaHref: `/projects/${id}/brief/approve`,
      tone: "warning",
    };
  } else if (!project.activeBaselineVersionId) {
    nextBanner = {
      title: "Next up: align on the brief",
      description: "Type requirements, upload references, or record a voice note so both sides start clear.",
      ctaLabel: "Open Brief Builder",
      ctaHref: `/projects/${id}/brief`,
      tone: "violet",
    };
  } else if (openCRs.length > 0) {
    nextBanner = {
      title: `${openCRs.length} open change request${openCRs.length > 1 ? "s" : ""} to review`,
      description: "New requests are compared against your locked baseline separately from normal revisions.",
      ctaLabel: "Inspect Request",
      ctaHref: `/projects/${id}/requests/${openCRs[0]?.id}`,
      tone: "warning",
    };
  }

  return (
    <div className="space-y-6">
      {/* 5-phase journey progress */}
      <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
          {PHASES.map((phase, idx) => {
            const num = idx + 1;
            const done = activePhase > num || project.status === "completed";
            const current = activePhase === num && project.status !== "completed";
            return (
              <div key={phase} className="flex items-center gap-2 shrink-0 flex-1 min-w-[96px]">
                <span
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold shrink-0",
                    done
                      ? "bg-success text-white"
                      : current
                      ? "bg-violet-solid text-white"
                      : "bg-surface-subtle text-ink-muted"
                  )}
                >
                  {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : num}
                </span>
                <span
                  className={cn(
                    "text-xs font-medium whitespace-nowrap",
                    current ? "text-navy font-semibold" : done ? "text-success-ink" : "text-ink-muted"
                  )}
                >
                  {phase}
                </span>
                {idx < PHASES.length - 1 && (
                  <div className={cn("hidden sm:block h-px flex-1", done ? "bg-success/50" : "bg-border")} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <NextStepBanner {...nextBanner} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left main column */}
        <div className="lg:col-span-8 space-y-5 min-w-0">
          {/* Summary */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle>About this project</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-ink-secondary leading-relaxed">{project.description}</p>
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="secondary" size="sm">
                  <Link href={`/projects/${id}/brief`}>Open Brief Builder</Link>
                </Button>
                <Button asChild variant="secondary" size="sm">
                  <Link href={`/projects/${id}/brief/clarifications`}>
                    <MessageSquareText className="h-3.5 w-3.5" />
                    Clarifications {openClarifications > 0 ? `(${openClarifications})` : ""}
                  </Link>
                </Button>
                {project.activeBaselineVersionId && (
                  <Button asChild variant="secondary" size="sm">
                    <Link href={`/projects/${id}/requests/new`}>
                      <GitCompareArrows className="h-3.5 w-3.5" />
                      New Change Request
                    </Link>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Deliverables Snapshot */}
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="flex items-center gap-2">
                <Package className="h-[18px] w-[18px] text-violet-solid" />
                Deliverables ({deliverables.length})
              </CardTitle>
              <Link href={`/projects/${id}/deliverables`} className="text-xs font-semibold text-violet-solid hover:underline inline-flex items-center gap-1">
                Manage <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>
            <CardContent>
              {deliverables.length === 0 ? (
                <p className="text-sm text-ink-muted py-2">
                  Deliverables appear automatically once the brief baseline is locked — or upload one anytime.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {deliverables.map((d) => (
                    <Link
                      key={d.id}
                      href={`/projects/${id}/deliverables/${d.id}`}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 first:pt-0 last:pb-0 hover:text-violet-solid transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink truncate">{d.title}</p>
                        <p className="text-xs text-ink-muted mt-0.5">{d.formatSpec}</p>
                      </div>
                      <DeliverableStatusBadge status={d.status} />
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Open Change Requests */}
          {changeRequests.length > 0 && (
            <Card>
              <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="flex items-center gap-2">
                  <GitCompareArrows className="h-[18px] w-[18px] text-violet-solid" />
                  Change Requests ({changeRequests.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-border">
                {changeRequests.map((cr) => (
                  <Link
                    key={cr.id}
                    href={`/projects/${id}/requests/${cr.id}`}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">
                        <span className="font-mono text-violet-solid mr-2">{cr.code}</span>
                        {cr.title}
                      </p>
                      <p className="text-xs text-ink-muted mt-0.5">
                        Compared against Baseline {cr.pinnedBaselineLabel}
                      </p>
                    </div>
                    <ChangeStatusBadge status={cr.status} />
                  </Link>
                ))}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right rail */}
        <div className="lg:col-span-4 space-y-5">
          {/* Participants */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle>Participants</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-3">
                <AvatarCircle name={project.ownerProName} color="#182B4D" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink truncate">{project.ownerProName}</p>
                  <p className="text-xs text-ink-muted">Creative Professional</p>
                </div>
              </div>
              {project.clientName ? (
                <div className="flex items-center gap-3">
                  <AvatarCircle name={project.clientName} color="#6C63FF" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink truncate">{project.clientName}</p>
                    <p className="text-xs text-ink-muted">Client</p>
                  </div>
                </div>
              ) : pendingInvite ? (
                <div className="rounded-xl border border-border bg-ivory-soft p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-violet-solid" />
                      Invite pending
                    </span>
                    <StatusPill tone="warning">Pending</StatusPill>
                  </div>
                  <p className="text-xs text-ink-secondary truncate">{pendingInvite.email}</p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button asChild size="sm" variant="secondary">
                      <Link href={`/invite/${pendingInvite.token}`}>Open Invite Preview</Link>
                    </Button>
                    {role === "pro" && (
                      <Button size="sm" variant="ghost" onClick={() => revokeMut.mutate(pendingInvite.id)}>
                        Revoke
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                role === "pro" && (
                  <Button variant="secondary" size="sm" className="w-full" onClick={() => setInviteOpen(true)}>
                    <UserPlus className="h-4 w-4" />
                    Invite Client
                  </Button>
                )
              )}
            </CardContent>
          </Card>

          {/* Milestones & Revision Meter */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-violet-solid" />
                Terms &amp; Target Date
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-ink-secondary">Target delivery</span>
                <span className="font-semibold text-ink tabular-nums">
                  {formatShortDate(project.targetDueDate)}
                </span>
              </div>
              <div className="pt-3 border-t border-border">
                <RevisionRoundMeter
                  used={roundsUsed}
                  total={project.includedRevisionRounds}
                  corrections={correctionsCount}
                />
              </div>
              {project.activeBaselineLabel && (
                <Link
                  href={`/projects/${id}/scope`}
                  className="flex items-center justify-between rounded-xl bg-success-bg border border-[#c6ebd8] px-3 py-2 text-xs font-semibold text-success-ink hover:opacity-90"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4" />
                    Baseline {project.activeBaselineLabel} Locked
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </CardContent>
          </Card>

          {/* Recent Audit */}
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle>Recent updates</CardTitle>
              <Link href={`/projects/${id}/history`} className="text-xs font-semibold text-violet-solid hover:underline">
                Full log
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {auditEvents.slice(0, 4).map((ev) => (
                <div key={ev.id} className="text-xs space-y-0.5">
                  <p className="text-ink leading-snug">
                    <span className="font-semibold">{ev.actorName}</span> {ev.summary}
                  </p>
                  <p className="text-ink-muted">{formatRelativeTime(ev.createdAt)}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      <InviteClientDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        projectId={project.id}
        projectTitle={project.title}
      />
    </div>
  );
}
