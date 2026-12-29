"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  GitCompareArrows,
  History,
  LayoutGrid,
  Package,
  RefreshCw,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { projectService } from "@/services";
import { useSession } from "@/providers/app-providers";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ProjectStatusBadge } from "@/components/shared/badges";
import { ErrorState } from "@/components/shared/common";
import { InviteClientDialog } from "@/components/workflow/invite-client-dialog";

export default function ProjectWorkspaceLayout({ children }: { children: React.ReactNode }) {
  const { id } = useParams<{ id: string }>();
  const pathname = usePathname();
  const { role } = useSession();
  const [inviteOpen, setInviteOpen] = React.useState(false);

  const { data: ws, isLoading, isError, refetch } = useQuery({
    queryKey: ["workspace", id],
    queryFn: () => projectService.getWorkspace(id),
  });

  if (isLoading) {
    return (
      <div className="space-y-5 animate-pulse">
        <div className="h-6 w-40 rounded bg-neutral-bg" />
        <div className="h-24 rounded-2xl bg-surface border border-border" />
        <div className="h-80 rounded-2xl bg-surface border border-border" />
      </div>
    );
  }

  if (isError || !ws) {
    return (
      <ErrorState
        title="We couldn't open this project"
        description="It may have been removed in local demo storage. Head back to Projects to pick another."
        onRetry={() => void refetch()}
      />
    );
  }

  const { project, deliverables, feedback, changeRequests } = ws;
  const openRevs = feedback.filter((f) => f.status === "open").length;
  const openCRs = changeRequests.filter(
    (c) => !["approved_included", "amendment_locked", "declined"].includes(c.status)
  ).length;
  const reviewDels = deliverables.filter((d) => d.status === "in_review").length;

  const tabs = [
    { label: "Overview", href: `/projects/${id}`, icon: LayoutGrid, exact: true },
    { label: "Brief", href: `/projects/${id}/brief`, icon: FileText, match: `/projects/${id}/brief` },
    {
      label: project.activeBaselineLabel ? `Scope (${project.activeBaselineLabel})` : "Scope",
      href: `/projects/${id}/scope`,
      icon: ShieldCheck,
      match: `/projects/${id}/scope`,
    },
    {
      label: "Deliverables",
      href: `/projects/${id}/deliverables`,
      icon: Package,
      match: `/projects/${id}/deliverables`,
      badge: reviewDels,
    },
    {
      label: "Revisions",
      href: `/projects/${id}/revisions`,
      icon: RefreshCw,
      match: `/projects/${id}/revisions`,
      badge: openRevs,
    },
    {
      label: "Change Requests",
      href: `/projects/${id}/requests/new`,
      icon: GitCompareArrows,
      match: `/projects/${id}/requests`,
      badge: openCRs,
    },
    { label: "History", href: `/projects/${id}/history`, icon: History, match: `/projects/${id}/history` },
    {
      label: project.status === "completed" ? "Summary" : "Final Delivery",
      href: project.status === "completed" ? `/projects/${id}/summary` : `/projects/${id}/delivery`,
      icon: CheckCircle2,
      match: project.status === "completed" ? `/projects/${id}/summary` : `/projects/${id}/delivery`,
    },
  ];

  // Adaptive primary action
  let primaryCta: { label: string; href: string } | null = null;
  if (project.status === "completed") {
    primaryCta = { label: "View Summary", href: `/projects/${id}/summary` };
  } else if (project.status === "final_review") {
    primaryCta = {
      label: role === "client" ? "Review Final Delivery" : "View Delivery",
      href: `/projects/${id}/delivery`,
    };
  } else if (project.status === "pending_brief_approval") {
    primaryCta = { label: "Review & Approve Brief", href: `/projects/${id}/brief/approve` };
  } else if (!project.activeBaselineVersionId) {
    primaryCta = { label: "Open Brief Builder", href: `/projects/${id}/brief` };
  } else if (role === "client") {
    primaryCta = { label: "Submit Request", href: `/projects/${id}/requests/new` };
  } else {
    primaryCta = { label: "Manage Deliverables", href: `/projects/${id}/deliverables` };
  }

  return (
    <div className="space-y-5 min-w-0">
      {/* Breadcrumb */}
      <Link
        href="/projects"
        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-ink-secondary hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        All Projects
      </Link>

      {/* Open-canvas project header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="flex items-start gap-3.5 min-w-0">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-base font-bold text-white shadow-xs"
            style={{ backgroundColor: project.coverTone }}
          >
            {project.coverInitials}
          </div>
          <div className="min-w-0 space-y-1.5">
            <h1 className="font-serif text-[24px] sm:text-[28px] font-medium text-navy leading-tight break-words">
              {project.title}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
              <ProjectStatusBadge status={project.status} />
              {project.activeBaselineLabel && (
                <span className="inline-flex items-center gap-1 rounded-full bg-success-bg border border-[#c6ebd8] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-success-ink">
                  {project.activeBaselineLabel} Locked
                </span>
              )}
              <span>·</span>
              <span>{project.type}</span>
              <span>·</span>
              <span>
                {role === "pro"
                  ? project.clientName ?? "No client invited yet"
                  : project.ownerProName}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {role === "pro" && !project.clientId && (
            <Button variant="secondary" size="sm" onClick={() => setInviteOpen(true)}>
              <UserPlus className="h-4 w-4" />
              Invite Client
            </Button>
          )}
          {primaryCta && (
            <Button asChild size="sm">
              <Link href={primaryCta.href}>{primaryCta.label}</Link>
            </Button>
          )}
        </div>
      </div>

      {/* Horizontal scrollable sub-navigation */}
      <nav
        aria-label="Project workspace navigation"
        className="no-print border-b border-border flex items-center gap-1 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0"
      >
        {tabs.map((tab) => {
          const active = tab.exact
            ? pathname === tab.href
            : pathname === tab.href || (tab.match ? pathname.startsWith(tab.match) : false);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-2.5 text-xs sm:text-sm font-medium border-b-2 transition-colors shrink-0",
                active
                  ? "border-violet-solid text-navy"
                  : "border-transparent text-ink-secondary hover:text-ink hover:border-border-strong"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{tab.label}</span>
              {typeof tab.badge === "number" && tab.badge > 0 && (
                <span className="ml-0.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-violet-soft px-1 text-[10px] font-semibold text-violet-hover tabular-nums">
                  {tab.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="min-w-0">{children}</div>

      <InviteClientDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        projectId={project.id}
        projectTitle={project.title}
      />
    </div>
  );
}
