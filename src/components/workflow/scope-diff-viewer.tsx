"use client";

import * as React from "react";
import type { BriefVersion } from "@/types/domain";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/controls";
import { BaselineStamp } from "@/components/shared/badges";

interface DiffRow {
  reqId: string;
  status: "added" | "modified" | "removed" | "unchanged";
  beforeTitle?: string;
  beforeDesc?: string;
  afterTitle?: string;
  afterDesc?: string;
}

export function ScopeDiffViewer({ versions }: { versions: BriefVersion[] }) {
  const ordered = React.useMemo(
    () => [...versions].sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [versions]
  );

  const [leftId, setLeftId] = React.useState(ordered[0]?.id ?? "");
  const [rightId, setRightId] = React.useState(ordered[ordered.length - 1]?.id ?? "");

  React.useEffect(() => {
    if (ordered.length >= 2) {
      if (!leftId) setLeftId(ordered[0]!.id);
      if (!rightId) setRightId(ordered[ordered.length - 1]!.id);
    }
  }, [ordered, leftId, rightId]);

  if (ordered.length < 2) {
    return (
      <div className="rounded-2xl border border-dashed border-border-strong bg-ivory-soft p-6 text-center text-sm text-ink-secondary">
        Compare view unlocks automatically once a project has at least two brief or baseline versions.
      </div>
    );
  }

  const left = ordered.find((v) => v.id === leftId) ?? ordered[0]!;
  const right = ordered.find((v) => v.id === rightId) ?? ordered[ordered.length - 1]!;

  const allIds = Array.from(
    new Set([...left.requirements.map((r) => r.id), ...right.requirements.map((r) => r.id)])
  );

  const rows: DiffRow[] = allIds.map((reqId) => {
    const a = left.requirements.find((r) => r.id === reqId);
    const b = right.requirements.find((r) => r.id === reqId);
    if (!a && b) {
      return { reqId, status: "added", afterTitle: b.title, afterDesc: b.description };
    }
    if (a && !b) {
      return { reqId, status: "removed", beforeTitle: a.title, beforeDesc: a.description };
    }
    if (
      a &&
      b &&
      (a.title !== b.title || a.description !== b.description || a.formatSpec !== b.formatSpec || a.quantity !== b.quantity)
    ) {
      return {
        reqId,
        status: "modified",
        beforeTitle: a.title,
        beforeDesc: a.description,
        afterTitle: b.title,
        afterDesc: b.description,
      };
    }
    return {
      reqId,
      status: "unchanged",
      beforeTitle: a?.title,
      beforeDesc: a?.description,
      afterTitle: b?.title,
      afterDesc: b?.description,
    };
  });

  const changedCount = rows.filter((r) => r.status !== "unchanged").length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
        <div>
          <Label htmlFor="diff-left">Compare from</Label>
          <NativeSelect id="diff-left" className="mt-1.5 h-10" value={left.id} onChange={(e) => setLeftId(e.target.value)}>
            {ordered.map((v) => (
              <option key={v.id} value={v.id}>
                {v.versionLabel} ({v.state.replace(/_/g, " ")})
              </option>
            ))}
          </NativeSelect>
        </div>
        <div>
          <Label htmlFor="diff-right">Compare to</Label>
          <NativeSelect id="diff-right" className="mt-1.5 h-10" value={right.id} onChange={(e) => setRightId(e.target.value)}>
            {ordered.map((v) => (
              <option key={v.id} value={v.id}>
                {v.versionLabel} ({v.state.replace(/_/g, " ")})
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
        <div className="flex flex-wrap items-center gap-2">
          <BaselineStamp label={left.versionLabel} state={left.state} />
          <span>→</span>
          <BaselineStamp label={right.versionLabel} state={right.state} />
        </div>
        <span>
          {changedCount === 0
            ? "No requirement differences between these versions"
            : `${changedCount} requirement${changedCount === 1 ? "" : "s"} changed`}
        </span>
      </div>

      <div className="space-y-2.5">
        {rows.map((row) => (
          <div
            key={row.reqId}
            className={cn(
              "rounded-xl border p-4 space-y-2",
              row.status === "added" && "border-[#c6ebd8] bg-success-bg/70",
              row.status === "modified" && "border-[#f6dfb5] bg-warning-bg/60",
              row.status === "removed" && "border-[#f6cbcb] bg-danger-bg/60",
              row.status === "unchanged" && "border-border bg-surface"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-navy">{row.reqId}</span>
              <span
                className={cn(
                  "text-[11px] font-semibold uppercase tracking-wide",
                  row.status === "added" && "text-success-ink",
                  row.status === "modified" && "text-warning-ink",
                  row.status === "removed" && "text-danger-ink",
                  row.status === "unchanged" && "text-ink-muted"
                )}
              >
                {row.status}
              </span>
            </div>

            {row.status === "modified" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm">
                <div className="rounded-lg bg-surface/80 border border-border p-3">
                  <p className="text-[11px] font-semibold text-ink-muted mb-1">Before ({left.versionLabel})</p>
                  <p className="font-semibold text-ink">{row.beforeTitle}</p>
                  <p className="text-ink-secondary mt-0.5">{row.beforeDesc}</p>
                </div>
                <div className="rounded-lg bg-surface border border-[#f6dfb5] p-3">
                  <p className="text-[11px] font-semibold text-warning-ink mb-1">After ({right.versionLabel})</p>
                  <p className="font-semibold text-ink">{row.afterTitle}</p>
                  <p className="text-ink-secondary mt-0.5">{row.afterDesc}</p>
                </div>
              </div>
            ) : row.status === "removed" ? (
              <div className="text-xs sm:text-sm line-through text-danger-ink/90">
                <p className="font-semibold">{row.beforeTitle}</p>
                <p className="mt-0.5">{row.beforeDesc}</p>
              </div>
            ) : (
              <div className="text-xs sm:text-sm">
                <p className="font-semibold text-ink">{row.afterTitle ?? row.beforeTitle}</p>
                <p className="text-ink-secondary mt-0.5">{row.afterDesc ?? row.beforeDesc}</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
