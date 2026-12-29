"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { addDays } from "date-fns";
import { toast } from "sonner";
import { createProjectSchema } from "@/lib/validation";
import { PROJECT_TYPES } from "@/lib/constants";
import { projectService } from "@/services";
import { useSession } from "@/providers/app-providers";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, Textarea } from "@/components/ui/input";
import { NativeSelect, Switch } from "@/components/ui/controls";
import { EditorialHeader, EmptyState } from "@/components/shared/common";

type FormValues = {
  title: string;
  type: string;
  description: string;
  targetDueDate: string;
  includedRevisionRounds: number;
  briefOwner: "client" | "pro" | "collaborative";
  inviteClientNow: boolean;
  clientName?: string;
  clientEmail?: string;
  inviteNote?: string;
};

const STEPS = [
  { id: 1, title: "Project Basics" },
  { id: 2, title: "Working Terms" },
  { id: 3, title: "Invite Client" },
];

export default function CreateProjectPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const { role } = useSession();
  const [step, setStep] = React.useState(1);

  const form = useForm<FormValues>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      title: "",
      type: "Brand Identity",
      description: "",
      targetDueDate: addDays(new Date(), 14).toISOString().slice(0, 10),
      includedRevisionRounds: 2,
      briefOwner: "collaborative",
      inviteClientNow: false,
      clientName: "",
      clientEmail: "",
      inviteNote: "",
    },
  });

  const createMut = useMutation({
    mutationFn: (values: FormValues) =>
      projectService.createProject({
        title: values.title,
        type: values.type,
        description: values.description,
        targetDueDate: values.targetDueDate,
        includedRevisionRounds: values.includedRevisionRounds,
        briefOwner: values.briefOwner,
        clientName: values.inviteClientNow ? values.clientName : undefined,
        clientEmail: values.inviteClientNow ? values.clientEmail : undefined,
        inviteNote: values.inviteClientNow ? values.inviteNote : undefined,
      }),
    onSuccess: (project) => {
      void qc.invalidateQueries({ queryKey: ["projects"] });
      toast.success(`"${project.title}" is ready. Next, shape the brief together.`);
      router.push(`/projects/${project.id}`);
    },
    onError: () => toast.error("Could not create the project. Please check your entries."),
  });

  if (role === "client") {
    return (
      <EmptyState
        title="Projects are created by creative professionals"
        description="Switch to the Professional view (top demo bar) to test creating a new project and inviting a client."
        action={
          <Button asChild variant="secondary">
            <Link href="/dashboard">Back to Dashboard</Link>
          </Button>
        }
      />
    );
  }

  const nextStep = async () => {
    const fields: (keyof FormValues)[] =
      step === 1
        ? ["title", "type", "description", "targetDueDate"]
        : ["includedRevisionRounds", "briefOwner"];
    const ok = await form.trigger(fields);
    if (ok) setStep((s) => Math.min(3, s + 1));
  };

  const inviteNow = form.watch("inviteClientNow");

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Link
        href="/projects"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Projects
      </Link>

      <EditorialHeader
        serif
        title="Let's bring your next project to life."
        subtitle="A few details will set up a calm, shared space for you and your client."
      />

      {/* Stepper */}
      <ol className="flex items-center gap-2 sm:gap-4" aria-label="Setup steps">
        {STEPS.map((s) => {
          const done = step > s.id;
          const active = step === s.id;
          return (
            <li key={s.id} className="flex items-center gap-2 flex-1 min-w-0">
              <span
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors",
                  done
                    ? "bg-success text-white"
                    : active
                    ? "bg-violet-solid text-white"
                    : "bg-surface border border-border-strong text-ink-muted"
                )}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : s.id}
              </span>
              <span
                className={cn(
                  "text-xs sm:text-sm font-medium truncate",
                  active ? "text-ink" : "text-ink-muted"
                )}
              >
                {s.title}
              </span>
            </li>
          );
        })}
      </ol>

      <form
        onSubmit={form.handleSubmit((v) => createMut.mutate(v))}
        className="rounded-2xl border border-border bg-surface p-6 sm:p-7 shadow-[var(--shadow-card)] space-y-5"
      >
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <Label htmlFor="cp-title">Project title</Label>
              <Input
                id="cp-title"
                className="mt-1.5"
                placeholder="e.g. Botanica Launch Packaging"
                {...form.register("title")}
              />
              <FieldError message={form.formState.errors.title?.message} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="cp-type">Project type</Label>
                <NativeSelect id="cp-type" className="mt-1.5" {...form.register("type")}>
                  {PROJECT_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </NativeSelect>
              </div>
              <div>
                <Label htmlFor="cp-due">Target delivery date</Label>
                <Input
                  id="cp-due"
                  type="date"
                  className="mt-1.5"
                  {...form.register("targetDueDate")}
                />
                <FieldError message={form.formState.errors.targetDueDate?.message} />
              </div>
            </div>
            <div>
              <Label htmlFor="cp-desc">Short summary</Label>
              <Textarea
                id="cp-desc"
                className="mt-1.5"
                placeholder="What are we creating together? This gives both sides immediate context."
                {...form.register("description")}
              />
              <FieldError message={form.formState.errors.description?.message} />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div>
              <Label htmlFor="cp-rounds">Included revision rounds</Label>
              <Input
                id="cp-rounds"
                type="number"
                min={0}
                max={10}
                className="mt-1.5 max-w-[140px]"
                {...form.register("includedRevisionRounds")}
              />
              <p className="text-xs text-ink-muted mt-1.5">
                Defect corrections against the agreed brief never consume an included revision round.
              </p>
              <FieldError message={form.formState.errors.includedRevisionRounds?.message} />
            </div>

            <div>
              <Label htmlFor="cp-owner">Who starts the brief?</Label>
              <NativeSelect id="cp-owner" className="mt-1.5" {...form.register("briefOwner")}>
                <option value="collaborative">Collaborative — both contribute ideas</option>
                <option value="client">Client submits requirements first</option>
                <option value="pro">I will draft the brief first</option>
              </NativeSelect>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-ivory-soft p-4">
              <div>
                <p className="text-sm font-semibold text-ink">Invite client now</p>
                <p className="text-xs text-ink-secondary mt-0.5">
                  You can also create the project as a draft and send an invite link later.
                </p>
              </div>
              <Controller
                control={form.control}
                name="inviteClientNow"
                render={({ field }) => (
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                )}
              />
            </div>

            {inviteNow && (
              <div className="space-y-4 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="cp-cname">Client name</Label>
                    <Input id="cp-cname" className="mt-1.5" placeholder="Client full name" {...form.register("clientName")} />
                    <FieldError message={form.formState.errors.clientName?.message} />
                  </div>
                  <div>
                    <Label htmlFor="cp-cemail">Client email</Label>
                    <Input id="cp-cemail" type="email" className="mt-1.5" placeholder="client@company.com" {...form.register("clientEmail")} />
                    <FieldError message={form.formState.errors.clientEmail?.message} />
                  </div>
                </div>
                <div>
                  <Label htmlFor="cp-note">Welcome note (optional)</Label>
                  <Textarea
                    id="cp-note"
                    className="mt-1.5 min-h-[84px]"
                    placeholder="Looking forward to working on this together..."
                    {...form.register("inviteNote")}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-border gap-3">
          {step > 1 ? (
            <Button type="button" variant="secondary" onClick={() => setStep((s) => s - 1)}>
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          ) : (
            <Button type="button" variant="ghost" onClick={() => router.push("/projects")}>
              Cancel
            </Button>
          )}

          {step < 3 ? (
            <Button type="button" onClick={() => void nextStep()}>
              Continue
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button type="submit" disabled={createMut.isPending}>
              {createMut.isPending
                ? "Creating..."
                : inviteNow
                ? "Create & Queue Invite"
                : "Create Project Draft"}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
