export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      ai_usage_logs: {
        Row: {
          actor_id: string | null
          created_at: string
          feature: string
          id: string
          model_name: string
          project_id: string | null
          status: string
          total_tokens: number | null
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          feature: string
          id?: string
          model_name: string
          project_id?: string | null
          status: string
          total_tokens?: number | null
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          feature?: string
          id?: string
          model_name?: string
          project_id?: string | null
          status?: string
          total_tokens?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_usage_logs_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_usage_logs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_events: {
        Row: {
          actor_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          event_type: string
          id: string
          metadata: NonNullable<Json>
          project_id: string
          summary: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          event_type: string
          id?: string
          metadata?: NonNullable<Json>
          project_id: string
          summary: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          event_type?: string
          id?: string
          metadata?: NonNullable<Json>
          project_id?: string
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_events_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      brief_approvals: {
        Row: {
          approver_id: string
          approver_role: Database["public"]["Enums"]["membership_role"]
          brief_version_id: string
          id: string
          invalidated_at: string | null
          note: string | null
          project_id: string
          signed_at: string
        }
        ComputedFields: never
        Insert: {
          approver_id: string
          approver_role: Database["public"]["Enums"]["membership_role"]
          brief_version_id: string
          id?: string
          invalidated_at?: string | null
          note?: string | null
          project_id: string
          signed_at?: string
        }
        Update: {
          approver_id?: string
          approver_role?: Database["public"]["Enums"]["membership_role"]
          brief_version_id?: string
          id?: string
          invalidated_at?: string | null
          note?: string | null
          project_id?: string
          signed_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "brief_approvals_approver_id_fkey"
            columns: ["approver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brief_approvals_brief_version_id_fkey"
            columns: ["brief_version_id"]
            isOneToOne: false
            referencedRelation: "brief_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brief_approvals_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      brief_inputs: {
        Row: {
          author_id: string
          content: string
          created_at: string
          duration_sec: number | null
          external_url: string | null
          file_name: string | null
          file_size_bytes: number | null
          file_type: string | null
          id: string
          kind: Database["public"]["Enums"]["brief_input_kind"]
          language: string | null
          project_id: string
          reviewed_at: string | null
          storage_path: string | null
          title: string
          transcript_segments: NonNullable<Json>
          transcript_status: Database["public"]["Enums"]["transcript_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          content?: string
          created_at?: string
          duration_sec?: number | null
          external_url?: string | null
          file_name?: string | null
          file_size_bytes?: number | null
          file_type?: string | null
          id?: string
          kind: Database["public"]["Enums"]["brief_input_kind"]
          language?: string | null
          project_id: string
          reviewed_at?: string | null
          storage_path?: string | null
          title: string
          transcript_segments?: NonNullable<Json>
          transcript_status?: Database["public"]["Enums"]["transcript_status"]
          updated_at?: string
        }
        Update: {
          author_id?: string
          content?: string
          created_at?: string
          duration_sec?: number | null
          external_url?: string | null
          file_name?: string | null
          file_size_bytes?: number | null
          file_type?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["brief_input_kind"]
          language?: string | null
          project_id?: string
          reviewed_at?: string | null
          storage_path?: string | null
          title?: string
          transcript_segments?: NonNullable<Json>
          transcript_status?: Database["public"]["Enums"]["transcript_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "brief_inputs_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brief_inputs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      brief_versions: {
        Row: {
          ai_generated: boolean
          ai_model_label: string | null
          content_hash: string | null
          created_at: string
          created_by: string
          exclusions: NonNullable<Json>
          id: string
          included_revision_rounds: number
          linked_change_request_id: string | null
          locked_at: string | null
          milestones: NonNullable<Json>
          parent_version_id: string | null
          project_id: string
          requirements: NonNullable<Json>
          state: Database["public"]["Enums"]["brief_version_state"]
          summary: string
          updated_at: string
          version_label: string
        }
        ComputedFields: never
        Insert: {
          ai_generated?: boolean
          ai_model_label?: string | null
          content_hash?: string | null
          created_at?: string
          created_by: string
          exclusions?: NonNullable<Json>
          id?: string
          included_revision_rounds?: number
          linked_change_request_id?: string | null
          locked_at?: string | null
          milestones?: NonNullable<Json>
          parent_version_id?: string | null
          project_id: string
          requirements?: NonNullable<Json>
          state?: Database["public"]["Enums"]["brief_version_state"]
          summary?: string
          updated_at?: string
          version_label: string
        }
        Update: {
          ai_generated?: boolean
          ai_model_label?: string | null
          content_hash?: string | null
          created_at?: string
          created_by?: string
          exclusions?: NonNullable<Json>
          id?: string
          included_revision_rounds?: number
          linked_change_request_id?: string | null
          locked_at?: string | null
          milestones?: NonNullable<Json>
          parent_version_id?: string | null
          project_id?: string
          requirements?: NonNullable<Json>
          state?: Database["public"]["Enums"]["brief_version_state"]
          summary?: string
          updated_at?: string
          version_label?: string
        }
        Relationships: [
          {
            foreignKeyName: "brief_versions_change_request_fk"
            columns: ["linked_change_request_id"]
            isOneToOne: false
            referencedRelation: "change_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brief_versions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brief_versions_parent_version_id_fkey"
            columns: ["parent_version_id"]
            isOneToOne: false
            referencedRelation: "brief_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brief_versions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      change_requests: {
        Row: {
          affected_req_ids: string[]
          attachment_paths: string[]
          code: string
          context_note: string | null
          created_at: string
          description: string
          id: string
          logged_on_behalf: boolean
          pinned_baseline_version_id: string
          project_id: string
          requested_due_date: string | null
          status: Database["public"]["Enums"]["change_request_status"]
          submitted_by: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          affected_req_ids?: string[]
          attachment_paths?: string[]
          code: string
          context_note?: string | null
          created_at?: string
          description: string
          id?: string
          logged_on_behalf?: boolean
          pinned_baseline_version_id: string
          project_id: string
          requested_due_date?: string | null
          status?: Database["public"]["Enums"]["change_request_status"]
          submitted_by: string
          title: string
          updated_at?: string
        }
        Update: {
          affected_req_ids?: string[]
          attachment_paths?: string[]
          code?: string
          context_note?: string | null
          created_at?: string
          description?: string
          id?: string
          logged_on_behalf?: boolean
          pinned_baseline_version_id?: string
          project_id?: string
          requested_due_date?: string | null
          status?: Database["public"]["Enums"]["change_request_status"]
          submitted_by?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "change_requests_pinned_baseline_version_id_fkey"
            columns: ["pinned_baseline_version_id"]
            isOneToOne: false
            referencedRelation: "brief_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "change_requests_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "change_requests_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      clarification_messages: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          project_id: string
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          id?: string
          project_id: string
          thread_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          project_id?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clarification_messages_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clarification_messages_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clarification_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "clarification_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      clarification_threads: {
        Row: {
          created_at: string
          created_by: string
          id: string
          linked_change_request_id: string | null
          linked_req_id: string | null
          project_id: string
          question: string
          resolution_summary: string | null
          resolved_at: string | null
          resolved_by: string | null
          source: string
          status: Database["public"]["Enums"]["clarification_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          linked_change_request_id?: string | null
          linked_req_id?: string | null
          project_id: string
          question: string
          resolution_summary?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          source?: string
          status?: Database["public"]["Enums"]["clarification_status"]
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          linked_change_request_id?: string | null
          linked_req_id?: string | null
          project_id?: string
          question?: string
          resolution_summary?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          source?: string
          status?: Database["public"]["Enums"]["clarification_status"]
        }
        Relationships: [
          {
            foreignKeyName: "clarification_threads_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clarification_threads_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clarification_threads_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      deliverable_versions: {
        Row: {
          deliverable_id: string
          external_url: string | null
          file_name: string
          file_size_bytes: number | null
          file_type: string
          id: string
          note: string
          project_id: string
          storage_path: string | null
          uploaded_at: string
          uploaded_by: string
          version_number: number
        }
        ComputedFields: never
        Insert: {
          deliverable_id: string
          external_url?: string | null
          file_name: string
          file_size_bytes?: number | null
          file_type: string
          id?: string
          note?: string
          project_id: string
          storage_path?: string | null
          uploaded_at?: string
          uploaded_by: string
          version_number: number
        }
        Update: {
          deliverable_id?: string
          external_url?: string | null
          file_name?: string
          file_size_bytes?: number | null
          file_type?: string
          id?: string
          note?: string
          project_id?: string
          storage_path?: string | null
          uploaded_at?: string
          uploaded_by?: string
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "deliverable_versions_deliverable_id_fkey"
            columns: ["deliverable_id"]
            isOneToOne: false
            referencedRelation: "deliverables"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deliverable_versions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deliverable_versions_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      deliverables: {
        Row: {
          created_at: string
          created_by: string
          description: string
          due_date: string | null
          format_spec: string
          id: string
          linked_req_id: string | null
          project_id: string
          status: Database["public"]["Enums"]["deliverable_status"]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          description?: string
          due_date?: string | null
          format_spec?: string
          id?: string
          linked_req_id?: string | null
          project_id: string
          status?: Database["public"]["Enums"]["deliverable_status"]
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string
          due_date?: string | null
          format_spec?: string
          id?: string
          linked_req_id?: string | null
          project_id?: string
          status?: Database["public"]["Enums"]["deliverable_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "deliverables_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deliverables_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      dictate_jobs: {
        Row: {
          cleaned_up_at: string | null
          created_at: string
          created_by: string
          id: string
          project_id: string
          sarvam_job_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          cleaned_up_at?: string | null
          created_at?: string
          created_by: string
          id?: string
          project_id: string
          sarvam_job_id: string
          status?: string
        }
        Update: {
          cleaned_up_at?: string | null
          created_at?: string
          created_by?: string
          id?: string
          project_id?: string
          sarvam_job_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "dictate_jobs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dictate_jobs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      feedback_items: {
        Row: {
          addressed_in_version: number | null
          author_id: string
          body: string
          created_at: string
          deliverable_id: string
          deliverable_version_number: number
          id: string
          kind: Database["public"]["Enums"]["feedback_kind"]
          linked_change_request_id: string | null
          pro_reply: string | null
          project_id: string
          round_number: number | null
          status: Database["public"]["Enums"]["feedback_status"]
        }
        ComputedFields: never
        Insert: {
          addressed_in_version?: number | null
          author_id: string
          body: string
          created_at?: string
          deliverable_id: string
          deliverable_version_number: number
          id?: string
          kind: Database["public"]["Enums"]["feedback_kind"]
          linked_change_request_id?: string | null
          pro_reply?: string | null
          project_id: string
          round_number?: number | null
          status?: Database["public"]["Enums"]["feedback_status"]
        }
        Update: {
          addressed_in_version?: number | null
          author_id?: string
          body?: string
          created_at?: string
          deliverable_id?: string
          deliverable_version_number?: number
          id?: string
          kind?: Database["public"]["Enums"]["feedback_kind"]
          linked_change_request_id?: string | null
          pro_reply?: string | null
          project_id?: string
          round_number?: number | null
          status?: Database["public"]["Enums"]["feedback_status"]
        }
        Relationships: [
          {
            foreignKeyName: "feedback_items_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedback_items_deliverable_id_fkey"
            columns: ["deliverable_id"]
            isOneToOne: false
            referencedRelation: "deliverables"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedback_items_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      final_deliveries: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          baseline_version_id: string
          handover_notes: string
          id: string
          package_links: NonNullable<Json>
          project_id: string
          submitted_at: string
          submitted_by: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          baseline_version_id: string
          handover_notes?: string
          id?: string
          package_links?: NonNullable<Json>
          project_id: string
          submitted_at?: string
          submitted_by: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          baseline_version_id?: string
          handover_notes?: string
          id?: string
          package_links?: NonNullable<Json>
          project_id?: string
          submitted_at?: string
          submitted_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "final_deliveries_accepted_by_fkey"
            columns: ["accepted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "final_deliveries_baseline_version_id_fkey"
            columns: ["baseline_version_id"]
            isOneToOne: false
            referencedRelation: "brief_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "final_deliveries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "final_deliveries_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          category: string
          created_at: string
          id: string
          project_id: string | null
          read_at: string | null
          recipient_id: string
          target_href: string
          title: string
        }
        ComputedFields: never
        Insert: {
          body: string
          category: string
          created_at?: string
          id?: string
          project_id?: string | null
          read_at?: string | null
          recipient_id: string
          target_href: string
          title: string
        }
        Update: {
          body?: string
          category?: string
          created_at?: string
          id?: string
          project_id?: string | null
          read_at?: string | null
          recipient_id?: string
          target_href?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_color: string
          company: string
          created_at: string
          default_voice_language: string
          email: string
          full_name: string
          id: string
          notification_prefs: NonNullable<Json>
          onboarding_completed: boolean
          timezone: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_color?: string
          company?: string
          created_at?: string
          default_voice_language?: string
          email: string
          full_name?: string
          id: string
          notification_prefs?: NonNullable<Json>
          onboarding_completed?: boolean
          timezone?: string
          title?: string
          updated_at?: string
        }
        Update: {
          avatar_color?: string
          company?: string
          created_at?: string
          default_voice_language?: string
          email?: string
          full_name?: string
          id?: string
          notification_prefs?: NonNullable<Json>
          onboarding_completed?: boolean
          timezone?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      project_invitations: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string
          expires_at: string
          first_step: string
          id: string
          invited_by: string
          invited_email: string
          invited_name: string
          note: string | null
          project_id: string
          status: Database["public"]["Enums"]["invitation_status"]
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          expires_at?: string
          first_step?: string
          id?: string
          invited_by: string
          invited_email: string
          invited_name: string
          note?: string | null
          project_id: string
          status?: Database["public"]["Enums"]["invitation_status"]
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          expires_at?: string
          first_step?: string
          id?: string
          invited_by?: string
          invited_email?: string
          invited_name?: string
          note?: string | null
          project_id?: string
          status?: Database["public"]["Enums"]["invitation_status"]
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_invitations_accepted_by_fkey"
            columns: ["accepted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_invitations_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_invitations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_memberships: {
        Row: {
          id: string
          invited_by: string | null
          joined_at: string
          project_id: string
          removed_at: string | null
          role: Database["public"]["Enums"]["membership_role"]
          status: Database["public"]["Enums"]["membership_status"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          invited_by?: string | null
          joined_at?: string
          project_id: string
          removed_at?: string | null
          role: Database["public"]["Enums"]["membership_role"]
          status?: Database["public"]["Enums"]["membership_status"]
          user_id: string
        }
        Update: {
          id?: string
          invited_by?: string | null
          joined_at?: string
          project_id?: string
          removed_at?: string | null
          role?: Database["public"]["Enums"]["membership_role"]
          status?: Database["public"]["Enums"]["membership_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_memberships_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_memberships_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          active_baseline_version_id: string | null
          archived_at: string | null
          brief_owner: string
          cover_initials: string
          cover_tone: string
          created_at: string
          description: string
          id: string
          included_revision_rounds: number
          owner_id: string
          project_type: string
          status: Database["public"]["Enums"]["project_status"]
          target_due_date: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active_baseline_version_id?: string | null
          archived_at?: string | null
          brief_owner?: string
          cover_initials?: string
          cover_tone?: string
          created_at?: string
          description?: string
          id?: string
          included_revision_rounds?: number
          owner_id: string
          project_type: string
          status?: Database["public"]["Enums"]["project_status"]
          target_due_date?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          active_baseline_version_id?: string | null
          archived_at?: string | null
          brief_owner?: string
          cover_initials?: string
          cover_tone?: string
          created_at?: string
          description?: string
          id?: string
          included_revision_rounds?: number
          owner_id?: string
          project_type?: string
          status?: Database["public"]["Enums"]["project_status"]
          target_due_date?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_active_baseline_fk"
            columns: ["active_baseline_version_id"]
            isOneToOne: false
            referencedRelation: "brief_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      scope_assessments: {
        Row: {
          baseline_version_id: string
          change_request_id: string
          cited_req_ids: string[]
          classification: Database["public"]["Enums"]["request_classification"]
          confidence: string
          created_at: string
          delta_bullets: NonNullable<Json>
          id: string
          is_mock: boolean
          missing_info: NonNullable<Json>
          model_label: string
          overlap_bullets: NonNullable<Json>
          pro_classification:
            | Database["public"]["Enums"]["request_classification"]
            | null
          pro_notes: string | null
          pro_override_reason: string | null
          pro_reviewed_at: string | null
          pro_reviewed_by: string | null
          project_id: string
          summary: string
          why_bullets: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          baseline_version_id: string
          change_request_id: string
          cited_req_ids?: string[]
          classification: Database["public"]["Enums"]["request_classification"]
          confidence: string
          created_at?: string
          delta_bullets?: NonNullable<Json>
          id?: string
          is_mock?: boolean
          missing_info?: NonNullable<Json>
          model_label: string
          overlap_bullets?: NonNullable<Json>
          pro_classification?:
            | Database["public"]["Enums"]["request_classification"]
            | null
          pro_notes?: string | null
          pro_override_reason?: string | null
          pro_reviewed_at?: string | null
          pro_reviewed_by?: string | null
          project_id: string
          summary: string
          why_bullets?: NonNullable<Json>
        }
        Update: {
          baseline_version_id?: string
          change_request_id?: string
          cited_req_ids?: string[]
          classification?: Database["public"]["Enums"]["request_classification"]
          confidence?: string
          created_at?: string
          delta_bullets?: NonNullable<Json>
          id?: string
          is_mock?: boolean
          missing_info?: NonNullable<Json>
          model_label?: string
          overlap_bullets?: NonNullable<Json>
          pro_classification?:
            | Database["public"]["Enums"]["request_classification"]
            | null
          pro_notes?: string | null
          pro_override_reason?: string | null
          pro_reviewed_at?: string | null
          pro_reviewed_by?: string | null
          project_id?: string
          summary?: string
          why_bullets?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "scope_assessments_baseline_version_id_fkey"
            columns: ["baseline_version_id"]
            isOneToOne: false
            referencedRelation: "brief_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scope_assessments_change_request_id_fkey"
            columns: ["change_request_id"]
            isOneToOne: false
            referencedRelation: "change_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scope_assessments_pro_reviewed_by_fkey"
            columns: ["pro_reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scope_assessments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      scope_decisions: {
        Row: {
          baseline_version_id: string
          change_request_id: string
          decided_at: string
          decider_id: string
          decider_role: Database["public"]["Enums"]["membership_role"]
          decision: Database["public"]["Enums"]["decision_choice"]
          id: string
          note: string | null
          project_id: string
        }
        ComputedFields: never
        Insert: {
          baseline_version_id: string
          change_request_id: string
          decided_at?: string
          decider_id: string
          decider_role: Database["public"]["Enums"]["membership_role"]
          decision: Database["public"]["Enums"]["decision_choice"]
          id?: string
          note?: string | null
          project_id: string
        }
        Update: {
          baseline_version_id?: string
          change_request_id?: string
          decided_at?: string
          decider_id?: string
          decider_role?: Database["public"]["Enums"]["membership_role"]
          decision?: Database["public"]["Enums"]["decision_choice"]
          id?: string
          note?: string | null
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scope_decisions_baseline_version_id_fkey"
            columns: ["baseline_version_id"]
            isOneToOne: false
            referencedRelation: "brief_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scope_decisions_change_request_id_fkey"
            columns: ["change_request_id"]
            isOneToOne: false
            referencedRelation: "change_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scope_decisions_decider_id_fkey"
            columns: ["decider_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scope_decisions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_final_delivery: {
        Args: { p_project_id: string }
        Returns: undefined
      }
      accept_project_invitation: {
        Args: { p_raw_token: string }
        Returns: string
      }
      approve_brief_version: {
        Args: { p_brief_version_id: string; p_note?: string }
        Returns: string
      }
      create_project_invitation: {
        Args: {
          p_email: string
          p_first_step?: string
          p_name: string
          p_note?: string
          p_project_id: string
        }
        Returns: {
          expires_at: string
          invitation_id: string
          raw_token: string
        }[]
      }
      has_active_membership: {
        Args: { p_project_id: string }
        Returns: boolean
      }
      is_project_client: { Args: { p_project_id: string }; Returns: boolean }
      is_project_owner_pro: { Args: { p_project_id: string }; Returns: boolean }
      lock_scope_amendment: {
        Args: { p_change_request_id: string }
        Returns: string
      }
      record_scope_decision: {
        Args: {
          p_change_request_id: string
          p_decision: Database["public"]["Enums"]["decision_choice"]
          p_note?: string
        }
        Returns: Database["public"]["Enums"]["change_request_status"]
      }
      storage_project_id: { Args: { object_name: string }; Returns: string }
    }
    Enums: {
      brief_input_kind:
        | "text_section"
        | "voice_note"
        | "reference_file"
        | "reference_link"
      brief_version_state:
        | "draft"
        | "pending_approval"
        | "locked"
        | "superseded"
      change_request_status:
        | "submitted"
        | "ai_analyzing"
        | "pro_review"
        | "needs_clarification"
        | "awaiting_decisions"
        | "needs_alignment"
        | "approved_included"
        | "amendment_pending"
        | "amendment_locked"
        | "declined"
      clarification_status: "open" | "resolved"
      decision_choice:
        | "approve_included"
        | "approve_amendment"
        | "approve_modified"
        | "decline"
        | "defer_clarification"
      deliverable_status:
        | "pending_upload"
        | "in_review"
        | "correction_open"
        | "revision_open"
        | "approved"
      feedback_kind: "correction" | "included_revision"
      feedback_status: "open" | "addressed" | "verified"
      invitation_status:
        | "pending"
        | "accepted"
        | "declined"
        | "revoked"
        | "expired"
      membership_role: "owner_pro" | "client"
      membership_status: "active" | "removed"
      project_status:
        | "draft"
        | "briefing"
        | "clarification_needed"
        | "pending_brief_approval"
        | "in_progress"
        | "in_review"
        | "revision_requested"
        | "final_review"
        | "completed"
        | "archived"
      request_classification:
        | "correction"
        | "included_revision"
        | "additional_deliverable"
        | "timeline_change"
        | "format_change"
        | "unclear"
      transcript_status:
        | "none"
        | "processing"
        | "needs_review"
        | "reviewed"
        | "failed"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      brief_input_kind: [
        "text_section",
        "voice_note",
        "reference_file",
        "reference_link",
      ],
      brief_version_state: [
        "draft",
        "pending_approval",
        "locked",
        "superseded",
      ],
      change_request_status: [
        "submitted",
        "ai_analyzing",
        "pro_review",
        "needs_clarification",
        "awaiting_decisions",
        "needs_alignment",
        "approved_included",
        "amendment_pending",
        "amendment_locked",
        "declined",
      ],
      clarification_status: ["open", "resolved"],
      decision_choice: [
        "approve_included",
        "approve_amendment",
        "approve_modified",
        "decline",
        "defer_clarification",
      ],
      deliverable_status: [
        "pending_upload",
        "in_review",
        "correction_open",
        "revision_open",
        "approved",
      ],
      feedback_kind: ["correction", "included_revision"],
      feedback_status: ["open", "addressed", "verified"],
      invitation_status: [
        "pending",
        "accepted",
        "declined",
        "revoked",
        "expired",
      ],
      membership_role: ["owner_pro", "client"],
      membership_status: ["active", "removed"],
      project_status: [
        "draft",
        "briefing",
        "clarification_needed",
        "pending_brief_approval",
        "in_progress",
        "in_review",
        "revision_requested",
        "final_review",
        "completed",
        "archived",
      ],
      request_classification: [
        "correction",
        "included_revision",
        "additional_deliverable",
        "timeline_change",
        "format_change",
        "unclear",
      ],
      transcript_status: [
        "none",
        "processing",
        "needs_review",
        "reviewed",
        "failed",
      ],
    },
  },
} as const
