/**
 * TypeScript Database Types mirroring supabase/migrations/001–004.
 *
 * Replace with live generated output once migrations are pushed:
 *   npx supabase gen types typescript --project-id pumbobswmahtnlstrifu --schema public > src/types/database.types.ts
 */
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type MembershipRole = "owner_pro" | "client";
export type ProjectStatusEnum =
  | "draft"
  | "briefing"
  | "clarification_needed"
  | "pending_brief_approval"
  | "in_progress"
  | "in_review"
  | "revision_requested"
  | "final_review"
  | "completed"
  | "archived";
export type RequestClassificationEnum =
  | "correction"
  | "included_revision"
  | "additional_deliverable"
  | "timeline_change"
  | "format_change"
  | "unclear";
export type ChangeRequestStatusEnum =
  | "submitted"
  | "ai_analyzing"
  | "pro_review"
  | "needs_clarification"
  | "awaiting_decisions"
  | "needs_alignment"
  | "approved_included"
  | "amendment_pending"
  | "amendment_locked"
  | "declined";
export type DecisionChoiceEnum =
  | "approve_included"
  | "approve_amendment"
  | "approve_modified"
  | "decline"
  | "defer_clarification";

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string;
          company: string;
          title: string;
          timezone: string;
          default_voice_language: string;
          avatar_color: string;
          onboarding_completed: boolean;
          notification_prefs: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["profiles"]["Row"]> & { id: string; email: string };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Row"]>;
        Relationships: [];
      };
      projects: {
        Row: {
          id: string;
          owner_id: string;
          title: string;
          project_type: string;
          description: string;
          cover_tone: string;
          cover_initials: string;
          status: ProjectStatusEnum;
          brief_owner: "client" | "pro" | "collaborative";
          target_due_date: string | null;
          included_revision_rounds: number;
          active_baseline_version_id: string | null;
          archived_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["projects"]["Row"]> & {
          owner_id: string;
          title: string;
          project_type: string;
        };
        Update: Partial<Database["public"]["Tables"]["projects"]["Row"]>;
        Relationships: [];
      };
      project_memberships: {
        Row: {
          id: string;
          project_id: string;
          user_id: string;
          role: MembershipRole;
          status: "active" | "removed";
          invited_by: string | null;
          joined_at: string;
          removed_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["project_memberships"]["Row"]> & {
          project_id: string;
          user_id: string;
          role: MembershipRole;
        };
        Update: Partial<Database["public"]["Tables"]["project_memberships"]["Row"]>;
        Relationships: [];
      };
      project_invitations: {
        Row: {
          id: string;
          project_id: string;
          invited_by: string;
          invited_email: string;
          invited_name: string;
          token_hash: string;
          note: string | null;
          first_step: "submit_brief" | "review_brief";
          status: "pending" | "accepted" | "declined" | "revoked" | "expired";
          expires_at: string;
          accepted_by: string | null;
          accepted_at: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["project_invitations"]["Row"]> & {
          project_id: string;
          invited_by: string;
          invited_email: string;
          invited_name: string;
          token_hash: string;
        };
        Update: Partial<Database["public"]["Tables"]["project_invitations"]["Row"]>;
        Relationships: [];
      };
      brief_inputs: {
        Row: {
          id: string;
          project_id: string;
          author_id: string;
          kind: "text_section" | "voice_note" | "reference_file" | "reference_link";
          title: string;
          content: string;
          storage_path: string | null;
          file_name: string | null;
          file_type: string | null;
          file_size_bytes: number | null;
          external_url: string | null;
          language: string | null;
          duration_sec: number | null;
          transcript_status: "none" | "processing" | "needs_review" | "reviewed" | "failed";
          transcript_segments: Json;
          reviewed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["brief_inputs"]["Row"]> & {
          project_id: string;
          author_id: string;
          kind: "text_section" | "voice_note" | "reference_file" | "reference_link";
          title: string;
        };
        Update: Partial<Database["public"]["Tables"]["brief_inputs"]["Row"]>;
        Relationships: [];
      };
      brief_versions: {
        Row: {
          id: string;
          project_id: string;
          created_by: string;
          version_label: string;
          state: "draft" | "pending_approval" | "locked" | "superseded";
          summary: string;
          requirements: Json;
          exclusions: Json;
          milestones: Json;
          included_revision_rounds: number;
          ai_generated: boolean;
          ai_model_label: string | null;
          parent_version_id: string | null;
          linked_change_request_id: string | null;
          content_hash: string | null;
          locked_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["brief_versions"]["Row"]> & {
          project_id: string;
          created_by: string;
          version_label: string;
        };
        Update: Partial<Database["public"]["Tables"]["brief_versions"]["Row"]>;
        Relationships: [];
      };
      brief_approvals: {
        Row: {
          id: string;
          project_id: string;
          brief_version_id: string;
          approver_id: string;
          approver_role: MembershipRole;
          note: string | null;
          signed_at: string;
          invalidated_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["brief_approvals"]["Row"]> & {
          project_id: string;
          brief_version_id: string;
          approver_id: string;
          approver_role: MembershipRole;
        };
        Update: Partial<Database["public"]["Tables"]["brief_approvals"]["Row"]>;
        Relationships: [];
      };
      clarification_threads: {
        Row: {
          id: string;
          project_id: string;
          linked_req_id: string | null;
          linked_change_request_id: string | null;
          source: "human" | "ai_flagged";
          question: string;
          status: "open" | "resolved";
          resolution_summary: string | null;
          created_by: string;
          resolved_by: string | null;
          resolved_at: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["clarification_threads"]["Row"]> & {
          project_id: string;
          question: string;
          created_by: string;
        };
        Update: Partial<Database["public"]["Tables"]["clarification_threads"]["Row"]>;
        Relationships: [];
      };
      clarification_messages: {
        Row: {
          id: string;
          thread_id: string;
          project_id: string;
          author_id: string;
          body: string;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["clarification_messages"]["Row"]> & {
          thread_id: string;
          project_id: string;
          author_id: string;
          body: string;
        };
        Update: Partial<Database["public"]["Tables"]["clarification_messages"]["Row"]>;
        Relationships: [];
      };
      deliverables: {
        Row: {
          id: string;
          project_id: string;
          linked_req_id: string | null;
          title: string;
          description: string;
          format_spec: string;
          due_date: string | null;
          status: "pending_upload" | "in_review" | "correction_open" | "revision_open" | "approved";
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["deliverables"]["Row"]> & {
          project_id: string;
          title: string;
          created_by: string;
        };
        Update: Partial<Database["public"]["Tables"]["deliverables"]["Row"]>;
        Relationships: [];
      };
      deliverable_versions: {
        Row: {
          id: string;
          deliverable_id: string;
          project_id: string;
          version_number: number;
          storage_path: string | null;
          file_name: string;
          file_type: string;
          file_size_bytes: number | null;
          external_url: string | null;
          note: string;
          uploaded_by: string;
          uploaded_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["deliverable_versions"]["Row"]> & {
          deliverable_id: string;
          project_id: string;
          version_number: number;
          file_name: string;
          file_type: string;
          uploaded_by: string;
        };
        Update: Partial<Database["public"]["Tables"]["deliverable_versions"]["Row"]>;
        Relationships: [];
      };
      feedback_items: {
        Row: {
          id: string;
          project_id: string;
          deliverable_id: string;
          deliverable_version_number: number;
          author_id: string;
          kind: "correction" | "included_revision";
          round_number: number | null;
          body: string;
          status: "open" | "addressed" | "verified";
          pro_reply: string | null;
          addressed_in_version: number | null;
          linked_change_request_id: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["feedback_items"]["Row"]> & {
          project_id: string;
          deliverable_id: string;
          deliverable_version_number: number;
          author_id: string;
          kind: "correction" | "included_revision";
          body: string;
        };
        Update: Partial<Database["public"]["Tables"]["feedback_items"]["Row"]>;
        Relationships: [];
      };
      change_requests: {
        Row: {
          id: string;
          project_id: string;
          code: string;
          pinned_baseline_version_id: string;
          submitted_by: string;
          logged_on_behalf: boolean;
          title: string;
          description: string;
          context_note: string | null;
          affected_req_ids: string[];
          requested_due_date: string | null;
          attachment_paths: string[];
          status: ChangeRequestStatusEnum;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["change_requests"]["Row"]> & {
          project_id: string;
          code: string;
          pinned_baseline_version_id: string;
          submitted_by: string;
          title: string;
          description: string;
        };
        Update: Partial<Database["public"]["Tables"]["change_requests"]["Row"]>;
        Relationships: [];
      };
      scope_assessments: {
        Row: {
          id: string;
          project_id: string;
          change_request_id: string;
          baseline_version_id: string;
          model_label: string;
          is_mock: boolean;
          classification: RequestClassificationEnum;
          confidence: "clear_match" | "needs_verification" | "insufficient_context";
          summary: string;
          why_bullets: Json;
          overlap_bullets: Json;
          delta_bullets: Json;
          missing_info: Json;
          cited_req_ids: string[];
          pro_reviewed_by: string | null;
          pro_classification: RequestClassificationEnum | null;
          pro_override_reason: string | null;
          pro_notes: string | null;
          pro_reviewed_at: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["scope_assessments"]["Row"]> & {
          project_id: string;
          change_request_id: string;
          baseline_version_id: string;
          model_label: string;
          classification: RequestClassificationEnum;
          confidence: "clear_match" | "needs_verification" | "insufficient_context";
          summary: string;
        };
        Update: Partial<Database["public"]["Tables"]["scope_assessments"]["Row"]>;
        Relationships: [];
      };
      scope_decisions: {
        Row: {
          id: string;
          project_id: string;
          change_request_id: string;
          decider_id: string;
          decider_role: MembershipRole;
          decision: DecisionChoiceEnum;
          note: string | null;
          baseline_version_id: string;
          decided_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["scope_decisions"]["Row"]> & {
          project_id: string;
          change_request_id: string;
          decider_id: string;
          decider_role: MembershipRole;
          decision: DecisionChoiceEnum;
          baseline_version_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["scope_decisions"]["Row"]>;
        Relationships: [];
      };
      final_deliveries: {
        Row: {
          id: string;
          project_id: string;
          baseline_version_id: string;
          handover_notes: string;
          package_links: Json;
          submitted_by: string;
          submitted_at: string;
          accepted_by: string | null;
          accepted_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["final_deliveries"]["Row"]> & {
          project_id: string;
          baseline_version_id: string;
          submitted_by: string;
        };
        Update: Partial<Database["public"]["Tables"]["final_deliveries"]["Row"]>;
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          recipient_id: string;
          project_id: string | null;
          category: "approvals" | "revisions" | "deliverables" | "briefs" | "invites";
          title: string;
          body: string;
          target_href: string;
          read_at: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["notifications"]["Row"]> & {
          recipient_id: string;
          category: "approvals" | "revisions" | "deliverables" | "briefs" | "invites";
          title: string;
          body: string;
          target_href: string;
        };
        Update: Partial<Database["public"]["Tables"]["notifications"]["Row"]>;
        Relationships: [];
      };
      audit_events: {
        Row: {
          id: string;
          project_id: string;
          actor_id: string | null;
          event_type: string;
          entity_type: string;
          entity_id: string | null;
          summary: string;
          metadata: Json;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["audit_events"]["Row"]> & {
          project_id: string;
          event_type: string;
          entity_type: string;
          summary: string;
        };
        Update: never;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      create_project_invitation: {
        Args: {
          p_project_id: string;
          p_email: string;
          p_name: string;
          p_first_step?: string;
          p_note?: string | null;
        };
        Returns: { invitation_id: string; raw_token: string; expires_at: string }[];
      };
      accept_project_invitation: {
        Args: { p_raw_token: string };
        Returns: string;
      };
      approve_brief_version: {
        Args: { p_brief_version_id: string; p_note?: string | null };
        Returns: string;
      };
      record_scope_decision: {
        Args: {
          p_change_request_id: string;
          p_decision: DecisionChoiceEnum;
          p_note?: string | null;
        };
        Returns: ChangeRequestStatusEnum;
      };
      lock_scope_amendment: {
        Args: { p_change_request_id: string };
        Returns: string;
      };
      accept_final_delivery: {
        Args: { p_project_id: string };
        Returns: undefined;
      };
    };
    Enums: {
      project_status: ProjectStatusEnum;
      change_request_status: ChangeRequestStatusEnum;
      decision_choice: DecisionChoiceEnum;
      request_classification: RequestClassificationEnum;
    };
    CompositeTypes: Record<string, never>;
  };
};
