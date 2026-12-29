"use client";

import * as React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, MailCheck } from "lucide-react";
import { resetPasswordSchema } from "@/lib/validation";
import { ScopeLockLogo } from "@/components/brand/scopelock-logo";
import { IS_MOCK_MODE } from "@/services";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";

export default function ResetPasswordPage() {
  const [sent, setSent] = React.useState(false);
  const form = useForm<{ email: string }>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { email: "" },
  });

  return (
    <div className="min-h-dvh bg-ivory flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-6">
        <Link href="/">
          <ScopeLockLogo />
        </Link>
        <div className="rounded-2xl border border-border bg-surface p-6 sm:p-7 shadow-[var(--shadow-card)] space-y-4">
          {sent ? (
            <div className="space-y-4 text-center py-2">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-info-bg text-info">
                <MailCheck className="h-6 w-6" />
              </div>
              <h1 className="font-serif text-2xl font-medium text-navy">Check your inbox</h1>
              <p className="text-sm text-ink-secondary leading-relaxed">
                If an account exists for that email, a reset link would be sent here once backend email delivery is wired up.
              </p>
              <Button asChild variant="secondary" className="w-full">
                <Link href="/auth/sign-in">Back to sign in</Link>
              </Button>
            </div>
          ) : (
            <form
              onSubmit={form.handleSubmit(async (v) => {
                if (!IS_MOCK_MODE) {
                  const supabase = createSupabaseBrowserClient();
                  await supabase.auth.resetPasswordForEmail(v.email.trim(), {
                    redirectTo: `${window.location.origin}/auth/callback?next=/settings`,
                  });
                }
                setSent(true);
              })}
              className="space-y-4"
            >
              <div className="space-y-1">
                <h1 className="font-serif text-2xl font-medium text-navy">Reset your password</h1>
                <p className="text-sm text-ink-secondary">
                  Enter the email linked to your account and we&rsquo;ll send recovery instructions.
                </p>
              </div>
              <div>
                <Label htmlFor="reset-email">Email address</Label>
                <Input id="reset-email" type="email" className="mt-1.5" placeholder="you@studio.com" {...form.register("email")} />
                <FieldError message={form.formState.errors.email?.message} />
              </div>
              <Button type="submit" className="w-full">Send reset link</Button>
              <Link
                href="/auth/sign-in"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to sign in
              </Link>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
