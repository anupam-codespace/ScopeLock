"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Mic, ShieldCheck, Users } from "lucide-react";
import { toast } from "sonner";
import { onboardingSchema } from "@/lib/validation";
import { VOICE_LANGUAGES } from "@/lib/constants";
import { useSession } from "@/providers/app-providers";
import { authService } from "@/services";
import { ScopeLockLogo } from "@/components/brand/scopelock-logo";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/controls";

type FormValues = {
  name: string;
  company?: string;
  title?: string;
  timezone: string;
  defaultVoiceLanguage: string;
};

export default function OnboardingPage() {
  const router = useRouter();
  const { user, role, refreshUser } = useSession();

  const form = useForm<FormValues>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      name: user?.name ?? "",
      company: user?.company ?? "",
      title: user?.title ?? "",
      timezone: user?.timezone ?? "Asia/Kolkata",
      defaultVoiceLanguage: user?.defaultVoiceLanguage ?? "en-IN",
    },
  });

  React.useEffect(() => {
    if (user) {
      form.reset({
        name: user.name,
        company: user.company,
        title: user.title,
        timezone: user.timezone,
        defaultVoiceLanguage: user.defaultVoiceLanguage,
      });
    }
  }, [user, form]);

  const finish = async (values: FormValues) => {
    await authService.updateProfile({ ...values, onboardingCompleted: true });
    await refreshUser();
    toast.success("Your creative workspace is ready.");
    router.push("/dashboard");
  };

  return (
    <div className="min-h-dvh bg-ivory flex flex-col items-center justify-center p-6 sm:p-10">
      <div className="w-full max-w-2xl space-y-6">
        <ScopeLockLogo />
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-violet-solid">
            {role === "pro" ? "Creative Professional Setup" : "Client Setup"}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-navy">
            Make this space feel like yours.
          </h1>
          <p className="text-sm text-ink-secondary">
            A few quick details help keep deadlines, voice notes, and shared briefs clear for everyone.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { icon: Users, title: "Shared workspace", desc: "One calm link for you and your collaborator." },
            { icon: Mic, title: "Voice-friendly briefs", desc: "Dictate thoughts and review every word first." },
            { icon: ShieldCheck, title: "Fair scope history", desc: "Locked baselines keep changes transparent." },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-xl border border-border bg-ivory-soft p-4 space-y-1.5">
                <Icon className="h-4 w-4 text-violet-solid" />
                <p className="text-xs font-semibold text-ink">{item.title}</p>
                <p className="text-xs text-ink-secondary leading-snug">{item.desc}</p>
              </div>
            );
          })}
        </div>

        <form
          onSubmit={form.handleSubmit(finish)}
          className="rounded-2xl border border-border bg-surface p-6 sm:p-7 shadow-[var(--shadow-card)] space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="ob-name">Display name</Label>
              <Input id="ob-name" className="mt-1.5" {...form.register("name")} />
              <FieldError message={form.formState.errors.name?.message} />
            </div>
            <div>
              <Label htmlFor="ob-company">{role === "pro" ? "Studio / brand name" : "Company / team"}</Label>
              <Input id="ob-company" className="mt-1.5" {...form.register("company")} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="ob-tz">Timezone (for deadlines)</Label>
              <NativeSelect id="ob-tz" className="mt-1.5" {...form.register("timezone")}>
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                <option value="UTC">UTC</option>
                <option value="America/New_York">America/New_York (ET)</option>
                <option value="Europe/London">Europe/London (GMT/BST)</option>
              </NativeSelect>
            </div>
            <div>
              <Label htmlFor="ob-lang">Preferred voice language</Label>
              <NativeSelect id="ob-lang" className="mt-1.5" {...form.register("defaultVoiceLanguage")}>
                {VOICE_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>{l.label}</option>
                ))}
              </NativeSelect>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-3 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={async () => {
                await authService.updateProfile({ onboardingCompleted: true });
                router.push("/dashboard");
              }}
            >
              Skip for now
            </Button>
            <Button type="submit" size="lg">
              Enter Workspace
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
