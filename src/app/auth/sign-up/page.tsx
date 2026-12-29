"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Briefcase, UserCheck, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { signUpSchema } from "@/lib/validation";
import { cn } from "@/lib/utils";
import { useSession } from "@/providers/app-providers";
import { authService, IS_MOCK_MODE } from "@/services";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { ScopeLockLogo } from "@/components/brand/scopelock-logo";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import { FieldError, Input, Label } from "@/components/ui/input";

type FormValues = {
  role: "pro" | "client";
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptedTerms: boolean;
};

export default function SignUpPage() {
  const router = useRouter();
  const { switchRole, refreshUser } = useSession();
  const [submitted, setSubmitted] = React.useState(false);
  const [needsVerify, setNeedsVerify] = React.useState(false);
  const [authErr, setAuthErr] = React.useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      role: "pro",
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      acceptedTerms: false,
    },
  });

  const selectedRole = form.watch("role");

  const onSubmit = async (values: FormValues) => {
    setAuthErr(null);
    if (IS_MOCK_MODE) {
      await switchRole(values.role);
      await authService.updateProfile({
        name: values.name,
        email: values.email,
        onboardingCompleted: false,
      });
      await refreshUser();
      setSubmitted(true);
      toast.success("Account preview created — let's finish setting up your workspace.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.auth.signUp({
      email: values.email.trim(),
      password: values.password,
      options: {
        data: { full_name: values.name.trim(), preferred_role: values.role },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
      },
    });
    if (error) {
      setAuthErr(error.message || "Could not create account. Please try again.");
      return;
    }
    if (data.session) {
      await refreshUser();
      toast.success("Account created! Let's personalize your workspace.");
      router.push("/onboarding");
      return;
    }
    setNeedsVerify(true);
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="min-h-dvh bg-ivory flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 text-center shadow-[var(--shadow-card)] space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success-bg text-success">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h1 className="font-serif text-2xl font-medium text-navy">
            {needsVerify ? "Check your inbox" : "You're almost in"}
          </h1>
          <p className="text-sm text-ink-secondary leading-relaxed">
            {needsVerify
              ? "We sent a verification link to your email address. Click it to confirm your account and start collaborating."
              : "In production, we'd send a verification link to your email. In local preview mode, you can head straight to onboarding."}
          </p>
          <Button size="lg" className="w-full" onClick={() => router.push(needsVerify ? "/auth/sign-in" : "/onboarding")}>
            {needsVerify ? "Go to Sign In" : "Continue to Onboarding"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-ivory flex flex-col items-center justify-center p-6 sm:p-10">
      <div className="w-full max-w-lg space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/">
            <ScopeLockLogo />
          </Link>
          <Link href="/auth/sign-in" className="text-sm font-medium text-ink-secondary hover:text-ink">
            Sign in
          </Link>
        </div>

        <div className="space-y-1">
          <h1 className="font-serif text-3xl font-medium text-navy">Create your ScopeLock space</h1>
          <p className="text-sm text-ink-secondary">
            Choose how you&rsquo;ll mostly collaborate. This is a local demo preview.
          </p>
        </div>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="rounded-2xl border border-border bg-surface p-6 sm:p-7 shadow-[var(--shadow-card)] space-y-5"
        >
          <div>
            <Label>How will you use ScopeLock?</Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
              {[
                { value: "pro" as const, icon: Briefcase, title: "Creative Professional", desc: "Create projects, invite clients, and deliver work." },
                { value: "client" as const, icon: UserCheck, title: "Client", desc: "Join invited projects, share briefs, and review work." },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = selectedRole === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => form.setValue("role", opt.value)}
                    className={cn(
                      "flex flex-col items-start gap-1.5 rounded-xl border p-4 text-left transition-colors cursor-pointer",
                      active
                        ? "border-violet bg-violet-tint"
                        : "border-border bg-ivory-soft hover:border-border-strong"
                    )}
                  >
                    <Icon className={cn("h-5 w-5", active ? "text-violet-solid" : "text-ink-muted")} />
                    <span className="text-sm font-semibold text-ink">{opt.title}</span>
                    <span className="text-xs text-ink-secondary leading-snug">{opt.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="su-name">Full name</Label>
              <Input id="su-name" className="mt-1.5" placeholder="Your name" {...form.register("name")} />
              <FieldError message={form.formState.errors.name?.message} />
            </div>
            <div>
              <Label htmlFor="su-email">Email address</Label>
              <Input id="su-email" type="email" className="mt-1.5" placeholder="you@example.com" {...form.register("email")} />
              <FieldError message={form.formState.errors.email?.message} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="su-pass">Password</Label>
              <Input id="su-pass" type="password" className="mt-1.5" placeholder="8+ characters" {...form.register("password")} />
              <FieldError message={form.formState.errors.password?.message} />
            </div>
            <div>
              <Label htmlFor="su-confirm">Confirm password</Label>
              <Input id="su-confirm" type="password" className="mt-1.5" placeholder="Repeat password" {...form.register("confirmPassword")} />
              <FieldError message={form.formState.errors.confirmPassword?.message} />
            </div>
          </div>

          <div>
            <Controller
              control={form.control}
              name="acceptedTerms"
              render={({ field }) => (
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={(v) => field.onChange(v === true)}
                    className="mt-0.5"
                  />
                  <span className="text-xs text-ink-secondary leading-relaxed">
                    I understand this is a local frontend demo with simulated AI features and mock storage.
                  </span>
                </label>
              )}
            />
            <FieldError message={form.formState.errors.acceptedTerms?.message} />
          </div>

          {authErr && (
            <div role="alert" className="rounded-xl border border-[#f6cbcb] bg-danger-bg px-3.5 py-2.5 text-xs font-medium text-danger-ink">
              {authErr}
            </div>
          )}

          <Button type="submit" size="lg" className="w-full" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "Creating account..." : IS_MOCK_MODE ? "Create Workspace Preview" : "Create Account"}
          </Button>
        </form>
      </div>
    </div>
  );
}
