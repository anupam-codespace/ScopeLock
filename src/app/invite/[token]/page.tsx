"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, CheckCircle2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { IS_MOCK_MODE, projectService } from "@/services";
import { formatShortDate } from "@/lib/utils";
import { useSession } from "@/providers/app-providers";
import { ScopeLockLogo, EditorialSpot } from "@/components/brand/scopelock-logo";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, ErrorState } from "@/components/shared/common";

export default function InviteAcceptPage() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const { user, refreshUser } = useSession();
  const [declineOpen, setDeclineOpen] = React.useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["invitation", token],
    queryFn: () => projectService.getInvitationByToken(token),
    enabled: IS_MOCK_MODE,
  });

  const acceptMut = useMutation({
    mutationFn: () => projectService.acceptInvitation(token),
    onSuccess: async (project) => {
      await refreshUser();
      await qc.invalidateQueries();
      toast.success(`Welcome to ${project.title}. Let's shape the brief together.`);
      router.push(`/projects/${project.id}/brief`);
    },
    onError: (e: Error) => toast.error(e.message || "Could not accept invitation."),
  });

  const declineMut = useMutation({
    mutationFn: () => projectService.declineInvitation(token),
    onSuccess: async () => {
      setDeclineOpen(false);
      await refetch();
      toast.info("Invitation declined.");
    },
  });

  return (
    <div className="min-h-dvh bg-ivory flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-lg space-y-6">
        <div className="text-center">
          <Link href="/" className="inline-flex">
            <ScopeLockLogo />
          </Link>
        </div>

        {!IS_MOCK_MODE ? (
          <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-[var(--shadow-card)] space-y-5">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-violet-solid">
                Private Project Invitation
              </p>
              <h1 className="font-serif text-[26px] sm:text-3xl font-medium text-navy leading-tight">
                You&rsquo;ve been invited to collaborate.
              </h1>
              <p className="text-sm text-ink-secondary leading-relaxed">
                For privacy, project details stay protected until you verify this invitation using the matching email account.
              </p>
            </div>
            {user ? (
              <div className="space-y-3">
                <p className="text-xs text-ink-muted">
                  Signed in as <strong>{user.email}</strong>
                </p>
                <Button
                  size="lg"
                  className="w-full"
                  onClick={() => acceptMut.mutate()}
                  disabled={acceptMut.isPending}
                >
                  {acceptMut.isPending ? "Verifying & joining..." : "Accept & Join Project"}
                </Button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-2.5">
                <Button asChild size="lg" className="flex-1">
                  <Link href={`/auth/sign-in?next=${encodeURIComponent(`/invite/${token}`)}`}>
                    Sign In to Accept
                  </Link>
                </Button>
                <Button asChild variant="secondary" size="lg" className="flex-1">
                  <Link href={`/auth/sign-up?next=${encodeURIComponent(`/invite/${token}`)}`}>
                    Create Client Account
                  </Link>
                </Button>
              </div>
            )}
          </div>
        ) : isLoading ? (
          <div className="h-72 rounded-2xl border border-border bg-surface animate-pulse" />
        ) : isError ? (
          <ErrorState onRetry={() => void refetch()} />
        ) : !data ? (
          <div className="rounded-2xl border border-border bg-surface p-8 text-center shadow-[var(--shadow-card)] space-y-4">
            <EditorialSpot motif="empty_invites" className="mx-auto" />
            <h1 className="font-serif text-2xl font-medium text-navy">Invitation not found</h1>
            <p className="text-sm text-ink-secondary">
              This link may have expired or been replaced. Ask your creative professional to send a fresh invite.
            </p>
            <Button asChild variant="secondary">
              <Link href="/dashboard">Go to Dashboard</Link>
            </Button>
          </div>
        ) : data.invitation.status === "accepted" ? (
          <div className="rounded-2xl border border-border bg-surface p-8 text-center shadow-[var(--shadow-card)] space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success-bg text-success">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h1 className="font-serif text-2xl font-medium text-navy">You&rsquo;ve already joined</h1>
            <p className="text-sm text-ink-secondary">
              Your workspace for <strong>{data.project.title}</strong> is ready whenever you are.
            </p>
            <Button asChild size="lg">
              <Link href={`/projects/${data.project.id}`}>Open Project Workspace</Link>
            </Button>
          </div>
        ) : data.invitation.status !== "pending" ? (
          <div className="rounded-2xl border border-border bg-surface p-8 text-center shadow-[var(--shadow-card)] space-y-4">
            <h1 className="font-serif text-2xl font-medium text-navy">
              Invitation {data.invitation.status}
            </h1>
            <p className="text-sm text-ink-secondary">
              This invitation is no longer active. Reach out to {data.project.ownerProName} if you need a new link.
            </p>
            <Button asChild variant="secondary">
              <Link href="/">Back to Home</Link>
            </Button>
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-[var(--shadow-card)] space-y-5">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-violet-solid">
                You&rsquo;re invited to collaborate
              </p>
              <h1 className="font-serif text-[26px] sm:text-3xl font-medium text-navy leading-tight">
                {data.project.title}
              </h1>
              <p className="text-sm text-ink-secondary">
                Invited by <strong>{data.project.ownerProName}</strong> · {data.project.ownerProCompany}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-ivory-soft p-4 space-y-2.5 text-sm text-ink-secondary">
              <p className="leading-relaxed">{data.project.description}</p>
              <div className="flex flex-wrap items-center gap-4 text-xs text-ink-muted pt-1">
                <span className="inline-flex items-center gap-1">
                  <CalendarClock className="h-3.5 w-3.5" />
                  Target: {formatShortDate(data.project.targetDueDate)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-success" />
                  {data.project.includedRevisionRounds} included revision rounds
                </span>
              </div>
            </div>

            {data.invitation.note && (
              <blockquote className="border-l-3 border-l-violet pl-4 text-sm text-ink italic">
                &ldquo;{data.invitation.note}&rdquo;
              </blockquote>
            )}

            <p className="text-xs text-ink-muted">
              Joining as <strong>Client</strong> ({data.invitation.email}). Expires {formatShortDate(data.invitation.expiresAt)}.
            </p>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <Button size="lg" className="flex-1" onClick={() => acceptMut.mutate()} disabled={acceptMut.isPending}>
                {acceptMut.isPending ? "Joining..." : "Accept & Join Project"}
              </Button>
              <Button variant="ghost" size="lg" onClick={() => setDeclineOpen(true)}>
                Decline
              </Button>
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={declineOpen}
        onOpenChange={setDeclineOpen}
        title="Decline this invitation?"
        description="You won't be added to this project workspace. You can always ask for a new invite later."
        confirmLabel="Decline invitation"
        destructive
        loading={declineMut.isPending}
        onConfirm={() => declineMut.mutate()}
      />
    </div>
  );
}
