"use client";

import * as React from "react";
import { RotateCcw, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { VOICE_LANGUAGES } from "@/lib/constants";
import { useSession } from "@/providers/app-providers";
import { authService } from "@/services";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { NativeSelect, Switch } from "@/components/ui/controls";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfirmDialog, EditorialHeader } from "@/components/shared/common";

export default function SettingsPage() {
  const { user, role, refreshUser, resetDemoData } = useSession();
  const [name, setName] = React.useState(user?.name ?? "");
  const [company, setCompany] = React.useState(user?.company ?? "");
  const [timezone, setTimezone] = React.useState(user?.timezone ?? "Asia/Kolkata");
  const [lang, setLang] = React.useState(user?.defaultVoiceLanguage ?? "en-IN");
  const [prefs, setPrefs] = React.useState(
    user?.emailNotifications ?? {
      briefUpdates: true,
      clarifications: true,
      deliverables: true,
      changeRequests: true,
      approvals: true,
      deadlineReminders: true,
    }
  );
  const [resetOpen, setResetOpen] = React.useState(false);

  React.useEffect(() => {
    if (user) {
      setName(user.name);
      setCompany(user.company);
      setTimezone(user.timezone);
      setLang(user.defaultVoiceLanguage);
      setPrefs(user.emailNotifications);
    }
  }, [user]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await authService.updateProfile({ name, company, timezone, defaultVoiceLanguage: lang });
    await refreshUser();
    toast.success("Profile preferences saved.");
  };

  const saveNotifs = async () => {
    await authService.updateProfile({ emailNotifications: prefs });
    await refreshUser();
    toast.success("Notification preferences updated.");
  };

  return (
    <div className="max-w-3xl space-y-6">
      <EditorialHeader
        title="Settings"
        subtitle="Manage your profile, notification rhythm, and voice language preferences."
      />

      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="voice">Voice &amp; AI</TabsTrigger>
          <TabsTrigger value="demo">Demo &amp; Security</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <form
            onSubmit={saveProfile}
            className="rounded-2xl border border-border bg-surface p-6 shadow-[var(--shadow-card)] space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="set-name">Display name</Label>
                <Input id="set-name" className="mt-1.5" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="set-company">{role === "pro" ? "Studio name" : "Company"}</Label>
                <Input id="set-company" className="mt-1.5" value={company} onChange={(e) => setCompany(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="set-email">Email</Label>
                <Input id="set-email" className="mt-1.5" value={user?.email ?? ""} disabled />
              </div>
              <div>
                <Label htmlFor="set-tz">Timezone</Label>
                <NativeSelect id="set-tz" className="mt-1.5" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
                  <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                  <option value="UTC">UTC</option>
                  <option value="America/New_York">America/New_York (ET)</option>
                  <option value="Europe/London">Europe/London</option>
                </NativeSelect>
              </div>
            </div>
            <div className="pt-2">
              <Button type="submit">Save Profile</Button>
            </div>
          </form>
        </TabsContent>

        <TabsContent value="notifications">
          <div className="rounded-2xl border border-border bg-surface p-6 shadow-[var(--shadow-card)] space-y-4">
            {(
              [
                { key: "briefUpdates", label: "Brief drafts & updates" },
                { key: "clarifications", label: "Clarification questions & replies" },
                { key: "deliverables", label: "New deliverables uploaded" },
                { key: "changeRequests", label: "Change requests & comparisons" },
                { key: "approvals", label: "Approval & baseline lock notices" },
                { key: "deadlineReminders", label: "Upcoming deadline reminders" },
              ] as const
            ).map((row) => (
              <div key={row.key} className="flex items-center justify-between gap-4 py-1">
                <span className="text-sm text-ink">{row.label}</span>
                <Switch
                  checked={prefs[row.key]}
                  onCheckedChange={(v) => setPrefs((prev) => ({ ...prev, [row.key]: v }))}
                />
              </div>
            ))}
            <div className="pt-3 border-t border-border">
              <Button onClick={() => void saveNotifs()}>Save Preferences</Button>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="voice">
          <div className="rounded-2xl border border-border bg-surface p-6 shadow-[var(--shadow-card)] space-y-5">
            <div>
              <Label htmlFor="set-lang">Default Sarvam Dictate transcription language</Label>
              <NativeSelect
                id="set-lang"
                className="mt-1.5 max-w-xs"
                value={lang}
                onChange={(e) => setLang(e.target.value)}
              >
                {VOICE_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>{l.label}</option>
                ))}
              </NativeSelect>
            </div>
            <div className="rounded-xl border border-[#dcd2fb] bg-violet-tint p-4 flex items-start gap-3">
              <Sparkles className="h-5 w-5 text-violet-solid shrink-0 mt-0.5" />
              <div className="text-sm text-ink-secondary space-y-1">
                <p className="font-semibold text-ink">How AI helps inside ScopeLock</p>
                <p>
                  Voice notes are transcribed for human review before structuring a brief. Scope comparisons always point back to your locked requirements — AI never quotes prices, approves work, or changes agreements on its own.
                </p>
                <p className="text-xs text-ink-muted pt-1">
                  Currently running in <strong>simulated local preview mode</strong> (real Sarvam APIs connect in a later stage).
                </p>
              </div>
            </div>
            <Button onClick={saveProfile}>Save Voice Preference</Button>
          </div>
        </TabsContent>

        <TabsContent value="demo">
          <div className="rounded-2xl border border-border bg-surface p-6 shadow-[var(--shadow-card)] space-y-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-success shrink-0 mt-0.5" />
              <div className="text-sm text-ink-secondary space-y-1">
                <p className="font-semibold text-ink">Local preview storage</p>
                <p>
                  Changes you make in this frontend demo are stored only in your browser&rsquo;s local storage. No Supabase database, real authentication, or Sarvam API credentials are exposed.
                </p>
              </div>
            </div>
            <div className="pt-3 border-t border-border">
              <Button variant="secondary" onClick={() => setResetOpen(true)}>
                <RotateCcw className="h-4 w-4" />
                Reset Demo Data
              </Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset local demo workspace?"
        description="This restores the initial sample projects, briefs, deliverables, and change requests inside your browser."
        confirmLabel="Reset demo data"
        onConfirm={() => {
          resetDemoData();
          setResetOpen(false);
        }}
      />
    </div>
  );
}
