"use client";

import Link from "next/link";
import { AlertTriangle, CheckCircle2, HelpCircle, ShieldCheck, Sparkles } from "lucide-react";
import type { AIAssessment, BriefRequirement } from "@/types/domain";
import { ClassificationBadge, SimulatedAIBadge } from "@/components/shared/badges";

export function AIAssessmentCard({
  assessment,
  baselineRequirements,
  projectId,
  baselineLabel,
}: {
  assessment: AIAssessment;
  baselineRequirements: BriefRequirement[];
  projectId: string;
  baselineLabel: string;
}) {
  const effectiveClass = assessment.proClassification ?? assessment.classification;

  return (
    <div className="rounded-2xl border border-[#dcd2fb] border-l-4 border-l-violet bg-violet-tint p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-hover">
              <Sparkles className="h-3.5 w-3.5" />
              Scope Comparison Assistant
            </span>
            <SimulatedAIBadge label={assessment.modelLabel} />
          </div>
          <p className="text-sm sm:text-[15px] font-medium text-ink leading-relaxed max-w-2xl">
            {assessment.summary}
          </p>
        </div>
        <ClassificationBadge classification={effectiveClass} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl bg-surface/90 border border-border p-4 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
            Why it reads this way
          </p>
          <ul className="space-y-1.5 text-sm text-ink leading-relaxed">
            {assessment.whyBullets.map((b, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-violet shrink-0" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl bg-surface/90 border border-border p-4 space-y-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-success-ink flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Overlaps Baseline {baselineLabel}
            </p>
            <ul className="mt-1.5 space-y-1 text-xs sm:text-sm text-ink-secondary">
              {assessment.overlapBullets.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          </div>
          <div className="pt-2 border-t border-border">
            <p className="text-xs font-semibold uppercase tracking-wide text-warning-ink flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5" />
              What feels new or changed
            </p>
            <ul className="mt-1.5 space-y-1 text-xs sm:text-sm text-ink-secondary">
              {assessment.deltaBullets.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {assessment.missingInfo.length > 0 && (
        <div className="rounded-xl bg-warning-bg border border-[#f6dfb5] p-3.5 flex items-start gap-2.5">
          <HelpCircle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-warning-ink space-y-1">
            <p className="font-semibold">A couple of details worth clarifying together:</p>
            <ul className="list-disc pl-4 space-y-0.5">
              {assessment.missingInfo.map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Cited baseline requirements */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-ink-secondary">
          Requirements referenced from Baseline {baselineLabel}:
        </p>
        <div className="flex flex-wrap gap-2">
          {assessment.citedReqIds.map((reqId) => {
            const match = baselineRequirements.find((r) => r.id === reqId);
            return (
              <Link
                key={reqId}
                href={`/projects/${projectId}/scope#${reqId}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs hover:border-violet transition-colors"
              >
                <span className="font-mono font-semibold text-violet-solid">{reqId}</span>
                {match && <span className="text-ink-secondary truncate max-w-[180px]">{match.title}</span>}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Explicit human-decision safety note */}
      <div className="flex items-start gap-2 pt-2 border-t border-[#dcd2fb] text-xs text-ink-secondary">
        <ShieldCheck className="h-4 w-4 text-navy shrink-0 mt-0.5" />
        <p>
          Helpful comparison only — ScopeLock AI never estimates pricing, quotes fees, approves work, or changes your agreement. Both parties always make the final call.
        </p>
      </div>
    </div>
  );
}
