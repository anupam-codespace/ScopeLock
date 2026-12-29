"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Archive, ArrowRight, History, Plus, Printer, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { projectService } from "@/services";
import { useSession } from "@/providers/app-providers";
import { formatDateTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/common";
import { EditorialSpot } from "@/components/brand/scopelock-logo";

export default function ProjectSummaryPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const { role } = useSession();
  const [archiveOpen, setArchiveOpen] = React.useState(false);

  const { data: ws } = useQuery({
    queryKey: ["workspace", id],
    queryFn: () => projectService.getWorkspace(id),
  });

  const archiveMut = useMutation({
    mutationFn: () => projectService.archiveProject(id),
    onSuccess: () => {
      setArchiveOpen(false);
      void qc.invalidateQueries({ queryKey: ["projects"] });
      toast.success("Project archived. Full record remains safely available.");
      router.push("/projects");
    },
  });

  if (!ws) return null;
  const { project, deliverables, feedback, changeRequests } = ws;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="rounded-3xl border border-[#c6ebd8] bg-success-bg p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6">
        <EditorialSpot motif="archive_folder" />
        <div className="space-y-2 text-center sm:text-left">
          <p className="text-xs font-semibold uppercase tracking-wider text-success-ink">
            Permanent Project Record
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-medium text-navy">
            That&rsquo;s a wrap.
          </h2>
          <p className="text-sm text-success-ink leading-relaxed">
            {project.finalDelivery?.acceptedAt
              ? `Final delivery was accepted by ${project.finalDelivery.acceptedByName} on ${formatDateTime(project.finalDelivery.acceptedAt)}.`
              : "Every baseline, deliverable, and decision stays permanently accessible for you both."}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        {[
          { label: "Final Baseline", value: project.activeBaselineLabel ?? "—" },
          { label: "Deliverables", value: deliverables.length },
          { label: "Change Requests", value: changeRequests.length },
          { label: "Revision Items", value: feedback.length },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-border bg-surface p-4 text-center shadow-[var(--shadow-card)]"
          >
            <p className="text-2xl font-bold text-navy tabular-nums">{stat.value}</p>
            <p className="text-xs text-ink-secondary mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <Link
          href={`/projects/${id}/scope`}
          className="flex items-center justify-between rounded-2xl border border-border bg-surface p-4 shadow-[var(--shadow-card)] hover:border-violet transition-colors"
        >
          <span className="flex items-center gap-2.5 text-sm font-semibold text-ink">
            <ShieldCheck className="h-5 w-5 text-success" />
            Final Approved Baseline
          </span>
          <ArrowRight className="h-4 w-4 text-ink-muted" />
        </Link>
        <Link
          href={`/projects/${id}/history`}
          className="flex items-center justify-between rounded-2xl border border-border bg-surface p-4 shadow-[var(--shadow-card)] hover:border-violet transition-colors"
        >
          <span className="flex items-center gap-2.5 text-sm font-semibold text-ink">
            <History className="h-5 w-5 text-violet-solid" />
            Complete Audit Timeline
          </span>
          <ArrowRight className="h-4 w-4 text-ink-muted" />
        </Link>
      </div>

      <div className="no-print flex flex-wrap items-center gap-3 pt-2">
        <Button variant="secondary" onClick={() => window.print()}>
          <Printer className="h-4 w-4" />
          Print / Save PDF
        </Button>
        {role === "pro" && project.status !== "archived" && (
          <>
            <Button variant="secondary" onClick={() => setArchiveOpen(true)}>
              <Archive className="h-4 w-4" />
              Archive Project
            </Button>
            <Button asChild>
              <Link href="/projects/new">
                <Plus className="h-4 w-4" />
                Start Follow-On Project
              </Link>
            </Button>
          </>
        )}
      </div>

      <ConfirmDialog
        open={archiveOpen}
        onOpenChange={setArchiveOpen}
        title="Archive this completed project?"
        description="It will move to your Archived filter, keeping every file, baseline, and approval safely readable."
        confirmLabel="Archive Project"
        onConfirm={() => archiveMut.mutate()}
      />
    </div>
  );
}
