"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, GitCompareArrows, Lock, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { changeRequestSchema } from "@/lib/validation";
import { changeRequestService, projectService } from "@/services";
import { useSession } from "@/providers/app-providers";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, Textarea } from "@/components/ui/input";
import { ChangeStatusBadge, SimulatedAIBadge } from "@/components/shared/badges";
import { EmptyState, FileDropzone } from "@/components/shared/common";

type FormValues = {
  title: string;
  description: string;
  contextNote?: string;
  requestedDueDate?: string;
  affectedReqIds: string[];
};

export default function NewChangeRequestPage() {
  return (
    <React.Suspense fallback={<div className="h-64 rounded-2xl bg-surface animate-pulse" />}>
      <NewChangeRequestInner />
    </React.Suspense>
  );
}

function NewChangeRequestInner() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const qc = useQueryClient();
  const { role } = useSession();

  const { data: ws } = useQuery({
    queryKey: ["workspace", id],
    queryFn: () => projectService.getWorkspace(id),
  });

  const [attachmentNames, setAttachmentNames] = React.useState<string[]>([]);

  const preTitle = searchParams.get("title") ?? "";
  const preDesc = searchParams.get("desc") ?? "";
  const preReqId = searchParams.get("reqId") ?? "";

  const form = useForm<FormValues>({
    resolver: zodResolver(changeRequestSchema),
    defaultValues: {
      title: preTitle,
      description: preDesc,
      contextNote: "",
      requestedDueDate: "",
      affectedReqIds: preReqId ? [preReqId] : [],
    },
  });

  const createMut = useMutation({
    mutationFn: (v: FormValues) =>
      changeRequestService.createChangeRequest(id, {
        ...v,
        requestedDueDate: v.requestedDueDate || undefined,
        attachmentNames,
        loggedOnBehalf: role === "pro",
      }),
    onSuccess: (req) => {
      void qc.invalidateQueries({ queryKey: ["workspace", id] });
      void qc.invalidateQueries({ queryKey: ["notifications"] });
      toast.success(`${req.code} submitted with a simulated scope comparison.`);
      router.push(`/projects/${id}/requests/${req.id}`);
    },
    onError: (e: Error) => toast.error(e.message || "Could not submit request."),
  });

  if (!ws) return null;

  const activeBaseline = ws.briefVersions.find((v) => v.id === ws.project.activeBaselineVersionId);
  const selectedReqs = form.watch("affectedReqIds");

  const toggleReq = (reqId: string) => {
    const next = selectedReqs.includes(reqId)
      ? selectedReqs.filter((x) => x !== reqId)
      : [...selectedReqs, reqId];
    form.setValue("affectedReqIds", next);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-serif text-2xl font-medium text-navy">Change Requests</h2>
          <p className="text-sm text-ink-secondary">
            New ideas stay separate from regular revisions so both sides can review what&rsquo;s included calmly.
          </p>
        </div>
        <SimulatedAIBadge label="Sarvam 105B Comparison (Mock)" />
      </div>

      {/* Existing requests list */}
      {ws.changeRequests.length > 0 && (
        <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-[var(--shadow-card)] space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Submitted on this project ({ws.changeRequests.length})
          </p>
          <div className="divide-y divide-border">
            {ws.changeRequests.map((cr) => (
              <Link
                key={cr.id}
                href={`/projects/${id}/requests/${cr.id}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 first:pt-0 last:pb-0 hover:text-violet-solid transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">
                    <span className="font-mono text-violet-solid mr-2">{cr.code}</span>
                    {cr.title}
                  </p>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Pinned to {cr.pinnedBaselineLabel} · By {cr.submittedByName}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <ChangeStatusBadge status={cr.status} />
                  <ArrowRight className="h-4 w-4 text-ink-muted" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {!activeBaseline ? (
        <EmptyState
          icon={<Lock className="h-5 w-5" />}
          title="Lock the brief baseline first"
          description="Change requests are always compared against an approved baseline. Finish signing the brief together first."
          action={
            <Button asChild>
              <Link href={`/projects/${id}/brief`}>Open Brief Builder</Link>
            </Button>
          }
        />
      ) : (
        <form
          onSubmit={form.handleSubmit((v) => createMut.mutate(v))}
          className="rounded-2xl border border-border bg-surface p-6 sm:p-7 shadow-[var(--shadow-card)] space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
            <div>
              <h3 className="text-[16px] font-semibold text-ink flex items-center gap-2">
                <GitCompareArrows className="h-4 w-4 text-violet-solid" />
                Submit a new request
              </h3>
              <p className="text-xs text-ink-muted mt-0.5">
                Automatically compared against locked Baseline <span className="font-mono font-semibold">{activeBaseline.versionLabel}</span>.
              </p>
            </div>
            {role === "pro" && (
              <span className="text-[11px] font-medium text-warning-ink bg-warning-bg px-2.5 py-1 rounded-full">
                Logged by Professional
              </span>
            )}
          </div>

          <div>
            <Label htmlFor="cr-title">Short title</Label>
            <Input
              id="cr-title"
              className="mt-1.5"
              placeholder="e.g. Add 5 vertical Instagram reel cutdowns"
              {...form.register("title")}
            />
            <FieldError message={form.formState.errors.title?.message} />
          </div>

          <div>
            <Label htmlFor="cr-desc">What would you like added or changed?</Label>
            <Textarea
              id="cr-desc"
              className="mt-1.5 min-h-[110px]"
              placeholder="Be specific about quantities, formats, or dates so the comparison is helpful."
              {...form.register("description")}
            />
            <FieldError message={form.formState.errors.description?.message} />
          </div>

          <div>
            <Label>Which baseline items does this relate to? (optional)</Label>
            <div className="flex flex-wrap gap-2 mt-2">
              {activeBaseline.requirements.map((r) => {
                const active = selectedReqs.includes(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => toggleReq(r.id)}
                    className={cn(
                      "rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors",
                      active
                        ? "border-violet bg-violet-soft text-violet-hover"
                        : "border-border bg-ivory-soft text-ink-secondary hover:border-border-strong"
                    )}
                  >
                    <span className="font-mono font-semibold">{r.id}</span> · {r.title}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="cr-due">Requested target date (optional)</Label>
              <Input id="cr-due" type="date" className="mt-1.5" {...form.register("requestedDueDate")} />
            </div>
            <div>
              <Label htmlFor="cr-ctx">Context note (optional)</Label>
              <Input id="cr-ctx" className="mt-1.5" placeholder="Why is this helpful now?" {...form.register("contextNote")} />
            </div>
          </div>

          <FileDropzone
            helperText="Attach any helpful reference file (local filename preview)"
            selectedFileName={attachmentNames[attachmentNames.length - 1]}
            onSelectFile={(f) => setAttachmentNames((p) => [...p, f.name])}
          />

          <div className="rounded-xl bg-violet-tint border border-[#dcd2fb] p-3.5 text-xs text-ink-secondary flex items-start gap-2">
            <Sparkles className="h-4 w-4 text-violet-solid shrink-0 mt-0.5" />
            <span>
              Submitting runs a <strong>simulated Sarvam 105B</strong> comparison against Baseline {activeBaseline.versionLabel}. Nothing changes automatically — both sides decide together.
            </span>
          </div>

          <div className="flex justify-end">
            <Button type="submit" size="lg" disabled={createMut.isPending}>
              {createMut.isPending ? "Comparing against baseline..." : "Submit & Compare Scope"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
