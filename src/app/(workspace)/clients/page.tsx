"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Mail, Plus, Search } from "lucide-react";
import { projectService } from "@/services";
import { useSession } from "@/providers/app-providers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AvatarCircle, StatusPill } from "@/components/shared/badges";
import { EditorialHeader, EmptyState } from "@/components/shared/common";

export default function ClientsDirectoryPage() {
  const { role } = useSession();
  const [query, setQuery] = React.useState("");

  const { data: clients = [] } = useQuery({
    queryKey: ["clients"],
    queryFn: () => projectService.listClients(),
    enabled: role === "pro",
  });

  const { data: projects = [] } = useQuery({
    queryKey: ["projects", role],
    queryFn: () => projectService.listProjects(role),
    enabled: role === "pro",
  });

  if (role === "client") {
    return (
      <EmptyState
        title="Clients directory is for professionals"
        description="As a client, you only see projects you've been invited to collaborate on."
        action={
          <Button asChild variant="secondary">
            <Link href="/projects">Go to My Projects</Link>
          </Button>
        }
      />
    );
  }

  const filtered = clients.filter((c) => {
    const q = query.trim().toLowerCase();
    return (
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.company.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <EditorialHeader
        title="Clients"
        subtitle="People you collaborate with across active and past projects."
        actions={
          <Button asChild size="pill">
            <Link href="/projects/new">
              <Plus className="h-4 w-4" />
              New Project
            </Link>
          </Button>
        }
      />

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search clients..."
          className="pl-10 h-10"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No clients found"
          description="Try another search or invite a client when creating a project."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((c) => {
            const clientProjects = projects.filter(
              (p) => p.clientEmail?.toLowerCase() === c.email.toLowerCase()
            );
            const activeCount = clientProjects.filter(
              (p) => p.status !== "completed" && p.status !== "archived"
            ).length;
            return (
              <div
                key={c.id}
                className="rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)] space-y-4"
              >
                <div className="flex items-start gap-3">
                  <AvatarCircle name={c.name} color={c.avatarColor} size="lg" />
                  <div className="min-w-0">
                    <h2 className="text-[15px] font-semibold text-ink truncate">{c.name}</h2>
                    <p className="text-xs text-ink-secondary truncate">{c.company}</p>
                    <p className="text-xs text-ink-muted truncate inline-flex items-center gap-1 mt-1">
                      <Mail className="h-3 w-3" /> {c.email}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-border">
                  <StatusPill tone={activeCount > 0 ? "info" : "neutral"}>
                    {activeCount} active project{activeCount === 1 ? "" : "s"}
                  </StatusPill>
                  <Link
                    href={`/projects?q=${encodeURIComponent(c.name)}`}
                    className="text-xs font-semibold text-violet-solid hover:underline"
                  >
                    View projects
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
