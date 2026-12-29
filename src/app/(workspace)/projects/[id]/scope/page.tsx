"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { GitCompareArrows, Lock, Printer } from "lucide-react";
import { projectService } from "@/services";
import { formatDateTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/controls";
import { BaselineStamp } from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/common";

export default function ScopeBaselinePage() {
  const { id } = useParams<{ id: string }>();
  const { data: ws } = useQuery({
    queryKey: ["workspace", id],
    queryFn: () => projectService.getWorkspace(id),
  });

  const lockedVersions = (ws?.briefVersions ?? []).filter(
    (v) => v.state === "locked" || v.state === "superseded"
  );
  const [selectedId, setSelectedId] = React.useState<string>("");

  React.useEffect(() => {
    if (!selectedId && lockedVersions.length > 0) {
      const active =
        lockedVersions.find((v) => v.id === ws?.project.activeBaselineVersionId) ??
        lockedVersions[0];
      if (active) setSelectedId(active.id);
    }
  }, [lockedVersions, selectedId, ws?.project.activeBaselineVersionId]);

  if (!ws) return null;

  if (lockedVersions.length === 0) {
    return (
      <EmptyState
        icon={<Lock className="h-5 w-5" />}
        title="No locked baseline yet"
        description="Once both you and your collaborator approve the brief, it becomes an immutable shared baseline here."
        action={
          <Button asChild>
            <Link href={`/projects/${id}/brief`}>Open Brief Builder</Link>
          </Button>
        }
      />
    );
  }

  const version = lockedVersions.find((v) => v.id === selectedId) ?? lockedVersions[0]!;

  return (
    <div className="max-w-4xl space-y-6">
      <div className="rounded-2xl border border-[#c6ebd8] bg-success-bg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <BaselineStamp label={version.versionLabel} state={version.state} hash={version.contentHash} />
          <p className="text-sm text-success-ink pt-1">
            {version.state === "locked"
              ? "Read-only shared agreement. New ideas are reviewed separately as Change Requests."
              : "Earlier baseline kept safely for reference and comparison."}
          </p>
        </div>
        <div className="no-print flex flex-wrap items-center gap-2">
          {lockedVersions.length > 1 && (
            <NativeSelect
              aria-label="Select scope version"
              value={version.id}
              onChange={(e) => setSelectedId(e.target.value)}
              className="h-9 w-40 bg-surface"
            >
              {lockedVersions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.versionLabel} ({v.state === "locked" ? "Active" : "Superseded"})
                </option>
              ))}
            </NativeSelect>
          )}
          <Button variant="secondary" size="sm" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" />
            Print / PDF
          </Button>
          <Button asChild size="sm">
            <Link href={`/projects/${id}/requests/new`}>
              <GitCompareArrows className="h-3.5 w-3.5" />
              Request Change
            </Link>
          </Button>
        </div>
      </div>

      {/* Summary prose on open card */}
      <section className="rounded-2xl border border-border bg-surface p-6 shadow-[var(--shadow-card)] space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Agreement Summary
          </p>
          <p className="text-sm sm:text-[15px] text-ink leading-relaxed">{version.summary}</p>
        </div>

        {/* Numbered anchorable requirements */}
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Approved Requirements ({version.requirements.length})
          </p>
          {version.requirements.map((r) => (
            <article
              key={r.id}
              id={r.id}
              className="scroll-mt-24 target:animate-citation-pulse rounded-xl border border-border bg-ivory-soft p-4 space-y-1.5"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold text-violet-solid bg-violet-soft px-2 py-0.5 rounded">
                  {r.id}
                </span>
                <span className="text-[11px] uppercase tracking-wider text-ink-muted font-medium">
                  {r.category}
                </span>
                {r.sourceLabel && (
                  <span className="text-[11px] text-ink-muted">· From {r.sourceLabel}</span>
                )}
              </div>
              <h3 className="text-[15px] font-semibold text-ink">{r.title}</h3>
              <p className="text-sm text-ink-secondary leading-relaxed">{r.description}</p>
              {(r.quantity || r.formatSpec || r.acceptanceCriteria) && (
                <div className="flex flex-wrap gap-x-5 gap-y-1 pt-1.5 text-xs text-ink-muted">
                  {r.quantity && <span><strong>Qty:</strong> {r.quantity}</span>}
                  {r.formatSpec && <span><strong>Format:</strong> {r.formatSpec}</span>}
                  {r.acceptanceCriteria && <span><strong>Acceptance:</strong> {r.acceptanceCriteria}</span>}
                </div>
              )}
            </article>
          ))}
        </div>

        {/* Exclusions */}
        {version.exclusions.length > 0 && (
          <div className="rounded-xl border border-border border-l-4 border-l-navy bg-ivory-soft p-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-navy">
              Explicitly out of scope
            </p>
            <ul className="list-disc pl-5 text-sm text-ink-secondary space-y-1">
              {version.exclusions.map((e, i) => (
                <li key={i}>{e}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Dual approval certificate */}
        <div className="pt-4 border-t border-border space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Sign-off Record
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {version.signatures.map((s) => (
              <div key={s.signerId + s.signerRole} className="rounded-xl border border-border bg-surface p-3.5 text-xs space-y-1">
                <p className="font-semibold text-ink">
                  {s.signerName} <span className="font-normal text-ink-muted">({s.signerRole === "pro" ? "Professional" : "Client"})</span>
                </p>
                <p className="text-ink-muted">{formatDateTime(s.signedAt)}</p>
                {s.note && <p className="italic text-ink-secondary">&ldquo;{s.note}&rdquo;</p>}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
