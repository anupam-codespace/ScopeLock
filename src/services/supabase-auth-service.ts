import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { AuthService } from "@/services/types";
import type { UserProfile, UserRole } from "@/types/domain";

/**
 * Live Supabase Auth + Profile adapter (active when NEXT_PUBLIC_DATA_MODE=supabase).
 * Uses only the publishable key; RLS protects public.profiles.
 */
export const supabaseAuthService: AuthService = {
  async getCurrentUser(): Promise<UserProfile> {
    const supabase = createSupabaseBrowserClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) {
      throw new Error("Not signed in.");
    }
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    const prefs = (profile?.notification_prefs ?? {}) as Partial<UserProfile["emailNotifications"]>;

    return {
      id: user.id,
      email: profile?.email ?? user.email ?? "",
      name: profile?.full_name ?? user.email ?? "User",
      // Global UI default only; authoritative role always lives on project_memberships.
      role: "pro",
      company: profile?.company ?? "",
      title: profile?.title ?? "",
      timezone: profile?.timezone ?? "Asia/Kolkata",
      defaultVoiceLanguage: profile?.default_voice_language ?? "en-IN",
      onboardingCompleted: profile?.onboarding_completed ?? false,
      emailNotifications: {
        briefUpdates: prefs.briefUpdates ?? true,
        clarifications: prefs.clarifications ?? true,
        deliverables: prefs.deliverables ?? true,
        changeRequests: prefs.changeRequests ?? true,
        approvals: prefs.approvals ?? true,
        deadlineReminders: prefs.deadlineReminders ?? true,
      },
      avatarColor: profile?.avatar_color ?? "#182B4D",
    };
  },

  async switchDemoRole(_role: UserRole): Promise<UserProfile> {
    // Role switching is only meaningful in local demo mode.
    return supabaseAuthService.getCurrentUser();
  },

  async updateProfile(patch: Partial<UserProfile>): Promise<UserProfile> {
    const supabase = createSupabaseBrowserClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error("Authentication required.");

    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: patch.name,
        company: patch.company,
        title: patch.title,
        timezone: patch.timezone,
        default_voice_language: patch.defaultVoiceLanguage,
        onboarding_completed: patch.onboardingCompleted,
        notification_prefs: patch.emailNotifications,
      })
      .eq("id", user.id);

    if (error) throw new Error("Unable to update profile.");
    return supabaseAuthService.getCurrentUser();
  },
};
