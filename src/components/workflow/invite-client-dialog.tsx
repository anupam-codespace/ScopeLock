"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Mail } from "lucide-react";
import { toast } from "sonner";
import { inviteClientSchema } from "@/lib/validation";
import { projectService } from "@/services";
import type { ProjectInvitation } from "@/types/domain";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, Textarea } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/controls";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type FormValues = {
  name: string;
  email: string;
  firstStep: "submit_brief" | "review_brief";
  note?: string;
};

export function InviteClientDialog({
  open,
  onOpenChange,
  projectId,
  projectTitle,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  projectTitle: string;
}) {
  const qc = useQueryClient();
  const [sentInvite, setSentInvite] = React.useState<ProjectInvitation | null>(null);
  const [copied, setCopied] = React.useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(inviteClientSchema),
    defaultValues: {
      name: "",
      email: "",
      firstStep: "submit_brief",
      note: "",
    },
  });

  React.useEffect(() => {
    if (!open) {
      setSentInvite(null);
      setCopied(false);
      form.reset();
    }
  }, [open, form]);

  const createInvite = useMutation({
    mutationFn: (values: FormValues) => projectService.createInvitation(projectId, values),
    onSuccess: (inv) => {
      setSentInvite(inv);
      void qc.invalidateQueries({ queryKey: ["workspace", projectId] });
      void qc.invalidateQueries({ queryKey: ["projects"] });
      toast.success(`Invitation created for ${inv.name} (local preview link).`);
    },
    onError: () => toast.error("Could not create the invitation. Please try again."),
  });

  const inviteUrl =
    sentInvite && typeof window !== "undefined"
      ? `${window.location.origin}/invite/${sentInvite.token}`
      : sentInvite
      ? `/invite/${sentInvite.token}`
      : "";

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.info("Copy the link manually from the field.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {!sentInvite ? (
          <form onSubmit={form.handleSubmit((v) => createInvite.mutate(v))}>
            <DialogHeader>
              <DialogTitle>Invite a client</DialogTitle>
              <DialogDescription>
                Invite your client to collaborate on <strong>{projectTitle}</strong>. In local preview mode, you&rsquo;ll get a working invitation link to open directly.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="inv-name">Client name</Label>
                <Input id="inv-name" className="mt-1.5" placeholder="e.g. Ananya Rao" {...form.register("name")} />
                <FieldError message={form.formState.errors.name?.message} />
              </div>
              <div>
                <Label htmlFor="inv-email">Client email</Label>
                <Input id="inv-email" type="email" className="mt-1.5" placeholder="name@company.com" {...form.register("email")} />
                <FieldError message={form.formState.errors.email?.message} />
              </div>
              <div>
                <Label htmlFor="inv-step">First step when they join</Label>
                <NativeSelect id="inv-step" className="mt-1.5" {...form.register("firstStep")}>
                  <option value="submit_brief">Submit project requirements (text, voice, or files)</option>
                  <option value="review_brief">Review my draft brief</option>
                </NativeSelect>
              </div>
              <div>
                <Label htmlFor="inv-note">Personal note (optional)</Label>
                <Textarea id="inv-note" className="mt-1.5 min-h-[84px]" placeholder="A warm note welcoming them to the workspace..." {...form.register("note")} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createInvite.isPending}>
                <Mail className="h-4 w-4" />
                {createInvite.isPending ? "Creating..." : "Create Invitation Link"}
              </Button>
            </DialogFooter>
          </form>
        ) : (
          <div>
            <DialogHeader>
              <DialogTitle>Invitation link ready</DialogTitle>
              <DialogDescription>
                No real email was sent (local preview mode). Share or open this link to test the client joining experience.
              </DialogDescription>
            </DialogHeader>
            <div className="rounded-xl border border-border bg-ivory-soft p-3.5 flex items-center gap-2">
              <code className="text-xs font-mono text-ink flex-1 truncate">{inviteUrl}</code>
              <Button type="button" size="sm" variant="secondary" onClick={copyLink}>
                {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
            <DialogFooter>
              <Button variant="secondary" onClick={() => onOpenChange(false)}>
                Done
              </Button>
              <Button asChild>
                <a href={`/invite/${sentInvite.token}`}>Open Invite Preview</a>
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
