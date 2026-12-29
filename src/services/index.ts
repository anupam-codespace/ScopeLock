/**
 * Single service swap point for ScopeLock frontend.
 *
 * - Default (`NEXT_PUBLIC_DATA_MODE=mock`): isolated local preview adapters so the
 *   Prompt 3 UI stays 100% navigable until remote Supabase migrations are pushed.
 * - Live (`NEXT_PUBLIC_DATA_MODE=supabase`): switches ALL core product workflows to
 *   real Supabase PostgreSQL + Auth + RLS + Storage RPCs, with NO fake AI output
 *   (Sarvam Dictate & Sarvam 105B belong to Prompt 6).
 */
import {
  mockAuthService,
  mockBriefService,
  mockChangeRequestService,
  mockDeliverableService,
  mockNotificationService,
  mockProjectService,
} from "@/services/mock-services";
import { mockAiService } from "@/services/mock-ai-service";
import { supabaseAuthService } from "@/services/supabase-auth-service";
import {
  disabledSarvamAiService,
  supabaseBriefService,
  supabaseChangeRequestService,
  supabaseDeliverableService,
  supabaseNotificationService,
  supabaseProjectService,
} from "@/services/supabase-services";

export const DATA_MODE =
  process.env.NEXT_PUBLIC_DATA_MODE === "supabase" ? "supabase" : "mock";

export const IS_MOCK_MODE = DATA_MODE === "mock";

export const authService =
  DATA_MODE === "supabase" ? supabaseAuthService : mockAuthService;

export const projectService =
  DATA_MODE === "supabase" ? supabaseProjectService : mockProjectService;

export const briefService =
  DATA_MODE === "supabase" ? supabaseBriefService : mockBriefService;

export const deliverableService =
  DATA_MODE === "supabase" ? supabaseDeliverableService : mockDeliverableService;

export const changeRequestService =
  DATA_MODE === "supabase" ? supabaseChangeRequestService : mockChangeRequestService;

export const notificationService =
  DATA_MODE === "supabase" ? supabaseNotificationService : mockNotificationService;

export const aiService =
  DATA_MODE === "supabase" ? disabledSarvamAiService : mockAiService;

export { resetDemoDb } from "@/services/mock-store";
