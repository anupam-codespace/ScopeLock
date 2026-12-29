"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { signInSchema } from "@/lib/validation";
import { useSession } from "@/providers/app-providers";
import { IS_MOCK_MODE } from "@/services";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { ScopeLockLogo, EditorialSpot } from "@/components/brand/scopelock-logo";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";

type FormValues = { email: string; password: string };

export default function SignInPage() {
  return (
    <React.Suspense fallback={<div className="min-h-dvh bg-ivory" />}>
      <SignInInner />
    </React.Suspense>
  );
}

function SignInInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextRaw = searchParams.get("next") ?? "/dashboard";
  const nextPath = nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "/dashboard";
  const { switchRole, refreshUser } = useSession();
  const [showPassword, setShowPassword] = React.useState(false);
  const [authErr, setAuthErr] = React.useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: FormValues) => {
    setAuthErr(null);
    if (IS_MOCK_MODE) {
      const inferredRole = values.email.toLowerCase().includes("client") ? "client" : "pro";
      await switchRole(inferredRole);
      toast.success("Signed in (local preview mode).");
      router.push(nextPath);
      return;
    }

    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: values.email.trim(),
      password: values.password,
    });
    if (error) {
      setAuthErr("Email or password didn't match. Please try again.");
      return;
    }
    await refreshUser();
    toast.success("Welcome back to ScopeLock.");
    router.push(nextPath);
  };

  return (
    <div className="min-h-dvh grid grid-cols-1 lg:grid-cols-12 bg-ivory">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-navy text-white p-10 xl:p-12">
        <Link href="/">
          <ScopeLockLogo tone="dark" showTagline />
        </Link>
        <div className="space-y-6 my-auto py-8">
          <EditorialSpot motif="auth_desk" />
          <h2 className="font-serif text-3xl font-medium leading-tight max-w-sm">
            Good work starts with shared clarity.
          </h2>
          <ul className="space-y-2.5 text-sm text-navy-muted">
            <li className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-[#b9b4ff] shrink-0" />
              Both parties approve the same brief version
            </li>
            <li className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-[#b9b4ff] shrink-0" />
              Corrections stay separate from revision rounds
            </li>
            <li className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-[#b9b4ff] shrink-0" />
              Calm, cited comparisons for new requests
            </li>
          </ul>
        </div>
        <p className="text-xs text-navy-muted">Local Preview Mode · Demo auth interface</p>
      </div>

      {/* Right Form Panel */}
      <div className="lg:col-span-7 flex flex-col items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden">
            <Link href="/">
              <ScopeLockLogo />
            </Link>
          </div>
          <div className="space-y-1.5">
            <h1 className="font-serif text-3xl font-medium text-navy">Welcome back</h1>
            <p className="text-sm text-ink-secondary">
              Sign in to pick up your creative projects where you left off.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-6 sm:p-7 shadow-[var(--shadow-card)] space-y-5">
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <Label htmlFor="signin-email">Email address</Label>
                <Input
                  id="signin-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@studio.com"
                  className="mt-1.5"
                  {...form.register("email")}
                />
                <FieldError message={form.formState.errors.email?.message} />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="signin-password">Password</Label>
                  <Link href="/auth/reset-password" className="text-xs font-medium text-violet-solid hover:underline">
                    Forgot password?
                  </Link>
                </div>
                <div className="relative mt-1.5">
                  <Input
                    id="signin-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    className="pr-11"
                    {...form.register("password")}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-ink-muted hover:text-ink cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <FieldError message={form.formState.errors.password?.message} />
              </div>

              {authErr && (
                <div role="alert" className="rounded-xl border border-[#f6cbcb] bg-danger-bg px-3.5 py-2.5 text-xs font-medium text-danger-ink">
                  {authErr}
                </div>
              )}

              <Button type="submit" size="lg" className="w-full" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? "Signing in..." : "Sign In"}
              </Button>
            </form>

            {IS_MOCK_MODE && (
              <div className="rounded-xl bg-violet-tint border border-[#dcd2fb] p-3 text-xs text-ink-secondary leading-relaxed">
                <strong>Demo tip:</strong> Authentication is simulated locally. Enter any valid email and 6+ character password — or jump straight in below.
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      await switchRole("pro");
                      router.push("/dashboard");
                    }}
                  >
                    Enter as Professional
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      await switchRole("client");
                      router.push("/dashboard");
                    }}
                  >
                    Enter as Client
                  </Button>
                </div>
              </div>
            )}
          </div>

          <p className="text-center text-sm text-ink-secondary">
            New to ScopeLock?{" "}
            <Link href="/auth/sign-up" className="font-semibold text-violet-solid hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
