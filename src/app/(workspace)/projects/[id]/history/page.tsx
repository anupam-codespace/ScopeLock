"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Download, History } from "lucide-react";
import { toast } from "sonner";
import { projectService } from "@/services";
import { formatDateTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AvatarCircle, BaselineStamp } from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/common";
import { ScopeDiffViewer } from "@/components/workflow/scope-diff-viewer";

export default function ProjectHistoryPage() {
  const { id } = useParams<{ id: string }>();
  const { data: ws } = useQuery({
    queryKey: ["workspace", id],
    queryFn: () => projectService.getWorkspace(id),
  });

  if (!ws) return null;

  const exportCsv = () => {
    const rows = [
      ["Timestamp", "Actor", "Role", "Event", "Summary"],
      ...ws.auditEvents.map((e) => [
        e.createdAt,
        e.actorName,
        e.actorRole,
        e.eventType,
        `"${e.summary.replace(/"/g, '""')}"`,
      ]),
    ];
    const blob = new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${ws.project.title.toLowerCase().replace(/\s+/g, "-")}-history.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("History exported as CSV.");
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-medium text-navy">Version History &amp; Audit Log</h2>
          <p className="text-sm text-ink-secondary">
            Every approved brief, amendment, upload, and decision stays permanently readable.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={exportCsv}>
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </Button>
      </div>

      <Tabs defaultValue="timeline">
        <TabsList>
          <TabsTrigger value="timeline">Audit Timeline ({ws.auditEvents.length})</TabsTrigger>
          <TabsTrigger value="versions">Scope Versions ({ws.briefVersions.length})</TabsTrigger>
          <TabsTrigger value="compare">Compare Versions</TabsTrigger>
        </TabsList>

        <TabsContent value="timeline">
          {ws.auditEvents.length === 0 ? (
            <EmptyState
              icon={<History className="h-5 w-5" />}
              title="No activity recorded yet"
              description="Updates will appear here chronologically as the project progresses."
            />
          ) : (
            <div className="rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)] divide-y divide-border">
              {ws.auditEvents.map((ev) => (
                <div key={ev.id} className="flex items-start gap-3 py-3.5 first:pt-0 last:pb-0">
                  <AvatarCircle
                    name={ev.actorName}
                    color={ev.actorRole === "pro" ? "#182B4D" : "#6C63FF"}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-sm text-ink">
                      <span className="font-semibold">{ev.actorName}</span>{" "}
                      <span className="text-ink-secondary">{ev.summary}</span>
                    </p>
                    <p className="text-xs text-ink-muted">{formatDateTime(ev.createdAt)}</p>
                  </div>
                  {ev.targetHref && (
                    <Link href={ev.targetHref} className="text-xs font-semibold text-violet-solid hover:underline shrink-0">
                      Open
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="versions">
          {ws.briefVersions.length === 0 ? (
            <EmptyState
              title="No brief versions yet"
              description="Drafts and locked baselines will appear here as they are created."
            />
          ) : (
            <div className="space-y-3">
              {ws.briefVersions.map((v) => (
                <div
                  key={v.id}
                  className="rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)] space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <BaselineStamp label={v.versionLabel} state={v.state} hash={v.contentHash} />
                    <span className="text-xs text-ink-muted">{formatDateTime(v.createdAt)}</span>
                  </div>
                  <p className="text-sm text-ink-secondary">{v.summary}</p>
                  <p className="text-xs text-ink-muted">
                    {v.requirements.length} requirement{v.requirements.length === 1 ? "" : "s"} ·{" "}
                    {v.signatures.length} signature{v.signatures.length === 1 ? "" : "s"}
                    {v.linkedChangeRequestId ? " · Created from approved amendment" : ""}
                  </p>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
        <TabsContent value="compare">
          <ScopeDiffViewer versions={ws.briefVersions} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
