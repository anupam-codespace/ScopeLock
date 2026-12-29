import Link from "next/link";
import { EditorialSpot } from "@/components/brand/scopelock-logo";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="min-h-dvh bg-ivory flex items-center justify-center p-6">
      <div className="max-w-md w-full text-center space-y-4">
        <EditorialSpot motif="empty_projects" className="mx-auto" />
        <h1 className="font-serif text-3xl font-medium text-navy">
          We couldn&rsquo;t find that page.
        </h1>
        <p className="text-sm text-ink-secondary leading-relaxed">
          The link may have moved or belongs to a project that isn&rsquo;t in your local preview workspace.
        </p>
        <div className="flex flex-wrap justify-center gap-2.5 pt-2">
          <Button asChild>
            <Link href="/dashboard">Go to Dashboard</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/projects">Browse Projects</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
