import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  GitCompareArrows,
  Lock,
  Mic,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ScopeLockLogo, EditorialSpot } from "@/components/brand/scopelock-logo";
import { Button } from "@/components/ui/button";
import { ClassificationBadge } from "@/components/shared/badges";

const FEATURES = [
  {
    icon: Mic,
    title: "Capture briefs naturally",
    description:
      "Write in a guided editor, drop reference files, or record a voice note — reviewed transcript first, never blind automation.",
  },
  {
    icon: Lock,
    title: "Lock a shared baseline",
    description:
      "Both sides approve the exact same version before work begins. Once signed, it becomes a calm, read-only reference.",
  },
  {
    icon: RefreshCw,
    title: "Keep revisions fair",
    description:
      "Defects against the approved brief stay Corrections and never burn your client's included revision rounds.",
  },
  {
    icon: GitCompareArrows,
    title: "Compare new ideas cleanly",
    description:
      "New requests are reviewed separately alongside cited baseline items, so both sides decide with zero guesswork.",
  },
];

const JOURNEY = [
  { step: "01", label: "Create & Invite", detail: "Start a project and bring your client into one shared workspace." },
  { step: "02", label: "Brief Together", detail: "Type, upload, or dictate ideas — then resolve open clarifications." },
  { step: "03", label: "Approve & Lock", detail: "Both parties sign the exact same brief to lock Baseline v1.0." },
  { step: "04", label: "Deliver & Review", detail: "Share work, track included revisions, and compare new requests calmly." },
  { step: "05", label: "Wrap Up", detail: "Hand over final assets and keep the complete project history forever." },
];

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-ivory text-ink flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-border/80 bg-ivory/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="rounded-lg">
            <ScopeLockLogo />
          </Link>
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-ink-secondary">
            <a href="#features" className="hover:text-ink transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-ink transition-colors">How it works</a>
            <a href="#clarity" className="hover:text-ink transition-colors">Revisions vs. Scope</a>
          </nav>
          <div className="flex items-center gap-2.5">
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link href="/auth/sign-in">Sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/dashboard">
                Open Demo
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-12 pb-16 sm:pt-20 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#dcd2fb] bg-violet-soft px-3.5 py-1 text-xs font-semibold text-violet-hover">
                <ShieldCheck className="h-3.5 w-3.5" />
                For creative professionals &amp; their clients
              </span>
              <h1 className="font-serif text-[38px] sm:text-[52px] font-medium leading-[1.08] tracking-tight text-navy">
                Create without scope confusion.
              </h1>
              <p className="text-base sm:text-lg text-ink-secondary leading-relaxed max-w-xl">
                A thoughtful collaboration workspace where briefs become shared agreements, normal revisions stay effortless, and new requests are compared with clarity — never awkward guesswork.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button asChild size="lg-pill">
                  <Link href="/dashboard">
                    Explore Interactive Demo
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="secondary" size="lg-pill">
                  <Link href="/invite/join-autumn-demo">Preview Client Invite</Link>
                </Button>
              </div>
              <p className="text-xs text-ink-muted flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-violet-solid" />
                Local frontend preview — simulated Sarvam Dictate &amp; Sarvam 105B workflows. No backend or sign-in required to explore.
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-border bg-surface p-6 sm:p-8 shadow-[var(--shadow-card)] flex flex-col items-center text-center gap-5">
                <EditorialSpot motif="welcome" />
                <div className="w-full text-left space-y-2.5 pt-2 border-t border-border">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-ink-secondary">Shared Brief Baseline</span>
                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-success-ink bg-success-bg px-2 py-0.5 rounded-full">
                      <Lock className="h-3 w-3" /> v1.0 LOCKED
                    </span>
                  </div>
                  <p className="text-xs text-ink-secondary leading-relaxed">
                    Every deliverable, format spec, exclusion, and revision round stays visible to both sides from kickoff to final handover.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features on soft white band */}
        <section id="features" className="bg-surface border-y border-border py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-violet-solid">
                Thoughtfully built
              </p>
              <h2 className="font-serif text-[28px] sm:text-[36px] font-medium text-navy leading-tight">
                Clarity that protects the work and the relationship.
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {FEATURES.map((f) => {
                const Icon = f.icon;
                return (
                  <div
                    key={f.title}
                    className="rounded-2xl border border-border bg-ivory-soft p-5 space-y-3"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-soft text-violet-solid">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-[15px] font-semibold text-ink">{f.title}</h3>
                    <p className="text-sm text-ink-secondary leading-relaxed">{f.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6-way classification clarity */}
        <section id="clarity" className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-violet-solid">
                Revisions vs. Scope Changes
              </p>
              <h2 className="font-serif text-[28px] sm:text-[34px] font-medium text-navy leading-tight">
                Not every tweak is extra scope.
              </h2>
              <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
                ScopeLock separates everyday adjustments from genuinely new deliverables. AI suggestions point to the exact baseline requirement they read — and both humans always decide what happens next.
              </p>
              <div className="flex items-center gap-2 text-xs text-ink-muted pt-1">
                <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
                <span>AI never quotes prices, approves work, or changes your agreement.</span>
              </div>
            </div>
            <div className="lg:col-span-7 flex flex-wrap gap-2.5">
              <div className="w-full rounded-2xl border border-border bg-surface p-6 shadow-[var(--shadow-card)] space-y-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Six distinct request states
                </p>
                <div className="flex flex-wrap gap-2.5">
                  <ClassificationBadge classification="correction" />
                  <ClassificationBadge classification="included_revision" />
                  <ClassificationBadge classification="additional_deliverable" />
                  <ClassificationBadge classification="timeline_change" />
                  <ClassificationBadge classification="format_change" />
                  <ClassificationBadge classification="unclear" />
                </div>
                <p className="text-sm text-ink-secondary leading-relaxed pt-2 border-t border-border">
                  A misspelled headline stays a <strong>Correction</strong> (zero revision rounds used). A new set of social templates is flagged clearly as a <strong>Potentially Additional Deliverable</strong> for both sides to review calmly.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="bg-navy text-white py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2 max-w-xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#b9b4ff]">
                  End-to-end flow
                </p>
                <h2 className="font-serif text-[28px] sm:text-[36px] font-medium leading-tight">
                  From first voice note to final handover.
                </h2>
              </div>
              <Button asChild size="pill">
                <Link href="/auth/sign-up">
                  Try the workspace
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {JOURNEY.map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl border border-navy-border bg-navy-surface p-5 space-y-2"
                >
                  <span className="font-mono text-xs font-semibold text-[#b9b4ff]">{item.step}</span>
                  <h3 className="text-sm font-semibold text-white">{item.label}</h3>
                  <p className="text-xs text-navy-muted leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-ivory py-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ink-muted">
          <ScopeLockLogo compact />
          <p>ScopeLock — Frontend Prototype (Local Preview Mode · Mock Data Only)</p>
          <div className="flex items-center gap-4">
            <Link href="/auth/sign-in" className="hover:text-ink">Sign in</Link>
            <Link href="/auth/sign-up" className="hover:text-ink">Sign up</Link>
            <Link href="/dashboard" className="hover:text-ink">Dashboard</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
