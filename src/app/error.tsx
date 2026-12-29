"use client";

import * as React from "react";
import Link from "next/link";
import { ErrorState } from "@/components/shared/common";
import { Button } from "@/components/ui/button";

export default function GlobalErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    void error;
  }, [error]);

  return (
    <div className="min-h-dvh bg-ivory flex items-center justify-center p-6">
      <div className="max-w-lg w-full space-y-4">
        <ErrorState
          title="Something unexpected interrupted this view"
          description="Your saved project data is safe. Try reloading this view or head back to your dashboard."
          onRetry={reset}
        />
        <div className="flex justify-center">
          <Button asChild variant="secondary" size="sm">
            <Link href="/dashboard">Return to Dashboard</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
