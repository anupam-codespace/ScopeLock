import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileEdit,
  HelpCircle,
  Lock,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Wrench,
} from "lucide-react";
import { cn, getInitials } from "@/lib/utils";
import {
  CHANGE_STATUS_META,
  CLASSIFICATION_META,
  DELIVERABLE_STATUS_META,
  PROJECT_STATUS_META,
  type BadgeTone,
} from "@/lib/constants";
import type {
  BriefVersionState,
  ChangeRequestStatus,
  DeliverableStatus,
  ProjectStatus,
  RequestClassification,
} from "@/types/domain";

const TONE_CLASSES: Record<BadgeTone, string> = {
  success: "bg-success-bg text-success-ink border-[#c6ebd8]",
  info: "bg-info-bg text-info-ink border-[#c9dcfb]",
  warning: "bg-warning-bg text-warning-ink border-[#f6dfb5]",
  purple: "bg-purple-bg text-purple-ink border-[#dcd2fb]",
  danger: "bg-danger-bg text-danger-ink border-[#f6cbcb]",
  neutral: "bg-neutral-bg text-neutral-ink border-border",
};

export function StatusPill({
  tone,
  children,
  className,
}: {
  tone: BadgeTone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap leading-5",
        TONE_CLASSES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function ProjectStatusBadge({ status, className }: { status: ProjectStatus; className?: string }) {
  const meta = PROJECT_STATUS_META[status];
  const Icon =
    status === "completed"
      ? CheckCircle2
      : status === "revision_requested" || status === "in_review"
      ? RefreshCw
      : status === "pending_brief_approval" || status === "clarification_needed" || status === "final_review"
      ? Clock
      : FileEdit;
  return (
    <StatusPill tone={meta.tone} className={className}>
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{meta.label}</span>
    </StatusPill>
  );
}

export function DeliverableStatusBadge({ status }: { status: DeliverableStatus }) {
  const meta = DELIVERABLE_STATUS_META[status];
  return (
    <StatusPill tone={meta.tone}>
      {status === "approved" && <CheckCircle2 className="h-3.5 w-3.5" />}
      {status === "correction_open" && <Wrench className="h-3.5 w-3.5" />}
      {status === "revision_open" && <RefreshCw className="h-3.5 w-3.5" />}
      {status === "in_review" && <Clock className="h-3.5 w-3.5" />}
      <span>{meta.label}</span>
    </StatusPill>
  );
}

export function ClassificationBadge({
  classification,
  compact = false,
}: {
  classification: RequestClassification;
  compact?: boolean;
}) {
  const meta = CLASSIFICATION_META[classification];
  const Icon =
    classification === "correction"
      ? Wrench
      : classification === "included_revision"
      ? RefreshCw
      : classification === "additional_deliverable"
      ? PlusCircle
      : classification === "timeline_change"
      ? CalendarClock
      : classification === "format_change"
      ? SlidersHorizontal
      : HelpCircle;

  return (
    <StatusPill tone={meta.tone}>
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{compact ? meta.shortLabel : meta.label}</span>
    </StatusPill>
  );
}

export function ChangeStatusBadge({ status }: { status: ChangeRequestStatus }) {
  const meta = CHANGE_STATUS_META[status];
  return (
    <StatusPill tone={meta.tone}>
      {status === "needs_alignment" && <AlertTriangle className="h-3.5 w-3.5" />}
      {status === "amendment_locked" && <ShieldCheck className="h-3.5 w-3.5" />}
      <span>{meta.label}</span>
    </StatusPill>
  );
}

export function BaselineStamp({
  label,
  state,
  hash,
}: {
  label: string;
  state: BriefVersionState;
  hash?: string;
}) {
  if (state === "locked") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c6ebd8] bg-success-bg px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-success-ink">
        <Lock className="h-3 w-3 shrink-0" />
        <span className="font-mono">{label} LOCKED</span>
        {hash && <span className="hidden sm:inline font-mono opacity-75">· {hash}</span>}
      </span>
    );
  }
  if (state === "superseded") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-neutral-bg px-2.5 py-0.5 text-[11px] font-medium text-ink-muted font-mono">
        {label} Superseded
      </span>
    );
  }
  if (state === "pending_approval") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f6dfb5] bg-warning-bg px-2.5 py-0.5 text-[11px] font-semibold text-warning-ink">
        <Clock className="h-3 w-3 shrink-0" />
        <span className="font-mono">{label}</span> Awaiting Sign-off
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border-strong bg-ivory-soft px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary font-mono">
      Draft {label}
    </span>
  );
}

export function AvatarCircle({
  name,
  color = "#182B4D",
  size = "md",
}: {
  name: string;
  color?: string;
  size?: "sm" | "md" | "lg";
}) {
  const dims =
    size === "sm" ? "h-7 w-7 text-[10px]" : size === "lg" ? "h-11 w-11 text-sm" : "h-9 w-9 text-xs";
  return (
    <span
      title={name}
      className={cn(
        "inline-flex items-center justify-center rounded-full font-semibold text-white shrink-0 select-none ring-2 ring-surface",
        dims
      )}
      style={{ backgroundColor: color }}
    >
      {getInitials(name)}
    </span>
  );
}

export function SimulatedAIBadge({ label = "Simulated Preview" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#dcd2fb] bg-violet-soft px-2.5 py-0.5 text-[11px] font-semibold text-violet-hover whitespace-nowrap">
      <Sparkles className="h-3 w-3 shrink-0" />
      <span>{label}</span>
    </span>
  );
}
