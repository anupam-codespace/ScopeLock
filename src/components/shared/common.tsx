"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, RefreshCw, Upload } from "lucide-react";
import { cn, formatBytes } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EditorialSpot, type IllustrationMotif } from "@/components/brand/scopelock-logo";

export function EditorialHeader({
  eyebrow,
  title,
  serif = false,
  subtitle,
  actions,
  className,
}: {
  eyebrow?: string;
  title: string;
  serif?: boolean;
  subtitle?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        className
      )}
    >
      <div className="min-w-0 space-y-1">
        {eyebrow && (
          <p className="text-xs font-semibold uppercase tracking-wider text-violet-solid">
            {eyebrow}
          </p>
        )}
        <h1
          className={cn(
            "text-ink tracking-tight leading-tight",
            serif
              ? "font-serif text-[28px] sm:text-[34px] font-medium"
              : "text-[22px] sm:text-[26px] font-bold"
          )}
        >
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-ink-secondary max-w-2xl leading-relaxed">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
    </div>
  );
}

export function MetricCard({
  label,
  value,
  icon,
  tone = "violet",
  href,
  helper,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  tone?: "violet" | "success" | "warning" | "info";
  href: string;
  helper?: string;
}) {
  const chip = {
    violet: "bg-violet-soft text-violet-solid",
    success: "bg-success-bg text-success",
    warning: "bg-warning-bg text-warning",
    info: "bg-info-bg text-info",
  }[tone];

  return (
    <Link
      href={href}
      className="group flex items-start gap-3.5 rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-[var(--shadow-card)] transition-all duration-150 hover:border-border-strong hover:shadow-[var(--shadow-popover)]"
    >
      <div className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", chip)}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-[26px] sm:text-[28px] font-bold leading-none tracking-tight text-ink tabular-nums">
          {value}
        </p>
        <p className="mt-1.5 text-xs sm:text-[13px] font-medium text-ink-secondary leading-snug">
          {label}
        </p>
        {helper && <p className="mt-0.5 text-[11px] text-ink-muted truncate">{helper}</p>}
      </div>
    </Link>
  );
}

export function EmptyState({
  motif,
  icon,
  title,
  description,
  action,
  className,
}: {
  motif?: IllustrationMotif;
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center py-10 px-6 rounded-2xl bg-ivory-soft border border-dashed border-border-strong",
        className
      )}
    >
      {motif ? (
        <EditorialSpot motif={motif} className="mb-3" />
      ) : icon ? (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-soft text-violet-solid">
          {icon}
        </div>
      ) : null}
      <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-ink-secondary leading-relaxed">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "Something didn't load cleanly",
  description = "Nothing was lost. Give it another try in a moment.",
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#f6cbcb] bg-danger-bg p-5"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-danger shrink-0 mt-0.5" />
        <div>
          <h3 className="text-sm font-semibold text-danger-ink">{title}</h3>
          <p className="text-sm text-danger-ink/90 mt-0.5">{description}</p>
        </div>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <RefreshCw className="h-3.5 w-3.5" />
          Try again
        </Button>
      )}
    </div>
  );
}

export function NextStepBanner({
  title,
  description,
  ctaLabel,
  ctaHref,
  tone = "violet",
  className,
}: {
  title: string;
  description: string;
  ctaLabel?: string;
  ctaHref?: string;
  tone?: "violet" | "success" | "warning";
  className?: string;
}) {
  const styles = {
    violet: "border-l-violet bg-violet-tint",
    success: "border-l-success bg-success-bg",
    warning: "border-l-warning bg-warning-bg",
  }[tone];

  return (
    <div
      className={cn(
        "flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border/70 border-l-4 px-4 py-3.5",
        styles,
        className
      )}
    >
      <div className="min-w-0">
        <p className="text-sm font-semibold text-ink">{title}</p>
        <p className="text-xs sm:text-sm text-ink-secondary mt-0.5 leading-relaxed">
          {description}
        </p>
      </div>
      {ctaLabel && ctaHref && (
        <Button asChild size="sm" variant={tone === "success" ? "navy" : "default"}>
          <Link href={ctaHref}>
            {ctaLabel}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      )}
    </div>
  );
}

export function RevisionRoundMeter({
  used,
  total,
  corrections,
}: {
  used: number;
  total: number;
  corrections: number;
}) {
  const pct = total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 100;
  const maxed = used >= total && total > 0;
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-ink">
          Included revision rounds: <span className="tabular-nums font-semibold">{used} / {total}</span>
        </span>
        <span className={cn("font-medium", maxed ? "text-warning-ink" : "text-ink-muted")}>
          {maxed ? "Allowance reached" : `${Math.max(0, total - used)} left`}
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-surface-subtle overflow-hidden">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-300",
            maxed ? "bg-warning" : "bg-violet-solid"
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-[11px] text-ink-muted">
        Corrections logged: <span className="tabular-nums font-medium text-ink-secondary">{corrections}</span>{" "}
        (never count against your included revision rounds).
      </p>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  destructive = false,
  ackLabel,
  loading = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  ackLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
}) {
  const [acked, setAcked] = React.useState(false);

  React.useEffect(() => {
    if (!open) setAcked(false);
  }, [open]);

  const canConfirm = !ackLabel || acked;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {ackLabel && (
          <label className="flex items-start gap-3 rounded-xl border border-border bg-ivory-soft p-3.5 cursor-pointer">
            <Checkbox
              checked={acked}
              onCheckedChange={(v) => setAcked(v === true)}
              className="mt-0.5"
            />
            <span className="text-xs sm:text-sm text-ink leading-relaxed">{ackLabel}</span>
          </label>
        )}
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant={destructive ? "danger" : "default"}
            onClick={onConfirm}
            disabled={!canConfirm || loading}
          >
            {loading ? "Working..." : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function FileDropzone({
  onSelectFile,
  accept = ".pdf,.png,.jpg,.jpeg,.svg,.webp,.zip,.mp4",
  helperText = "PDF, PNG, JPG, SVG, or ZIP up to 25 MB (local preview only)",
  selectedFileName,
  selectedFileSize,
}: {
  onSelectFile: (file: File) => void;
  accept?: string;
  helperText?: string;
  selectedFileName?: string;
  selectedFileSize?: number;
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const file = e.dataTransfer.files[0];
        if (file) onSelectFile(file);
      }}
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors cursor-pointer",
        dragging ? "border-violet bg-violet-soft/60" : "border-border-strong bg-ivory-soft hover:border-violet/60"
      )}
      onClick={() => inputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onSelectFile(file);
        }}
      />
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface border border-border text-violet-solid mb-2.5">
        <Upload className="h-5 w-5" />
      </div>
      {selectedFileName ? (
        <>
          <p className="text-sm font-semibold text-ink break-all">{selectedFileName}</p>
          <p className="text-xs text-ink-muted mt-0.5">
            {formatBytes(selectedFileSize)} · Click to replace file
          </p>
        </>
      ) : (
        <>
          <p className="text-sm font-medium text-ink">
            Drop a file here, or <span className="text-violet-solid underline">browse</span>
          </p>
          <p className="text-xs text-ink-muted mt-1">{helperText}</p>
        </>
      )}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 w-64 rounded-lg bg-neutral-bg" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 rounded-2xl bg-surface border border-border" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 h-80 rounded-2xl bg-surface border border-border" />
        <div className="h-80 rounded-2xl bg-surface border border-border" />
      </div>
    </div>
  );
}
