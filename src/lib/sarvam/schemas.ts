import { z } from "zod";

/**
 * Zod + JSON Schema pairs for strict validation of every Sarvam Dictate & Sarvam 105B response.
 * AI responses are NEVER trusted until validated against these schemas.
 */

export const DictateResultSchema = z.object({
  transcript: z.string(),
  text: z.string(),
  model: z.string().optional(),
  degraded: z.union([z.string(), z.boolean(), z.null()]).optional(),
});
export type DictateResult = z.infer<typeof DictateResultSchema>;

export const DictateJobResponseSchema = z.object({
  job_id: z.string(),
  job_state: z.string(),
  created_at: z.string().optional().nullable(),
  completed_at: z.string().optional().nullable(),
  expires_at: z.string().optional().nullable(),
  error: z.unknown().optional().nullable(),
  result: DictateResultSchema.optional().nullable(),
});
export type DictateJobResponse = z.infer<typeof DictateJobResponseSchema>;

// --- Capability A: Structured Brief Generation ---
export const StructuredBriefDraftSchema = z.object({
  summary: z.string(),
  deliverables: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      description: z.string(),
      quantity: z.string().nullable(),
      file_formats: z.string().nullable(),
      dimensions_or_specs: z.string().nullable(),
      deadline: z.string().nullable(),
      acceptance_criteria: z.string().nullable(),
      source_reference: z.string().nullable(),
      origin: z.enum(["user_fact", "ai_suggestion", "unconfirmed_assumption"]),
    })
  ),
  constraints: z.array(z.string()),
  exclusions: z.array(z.string()),
  missing_information: z.array(z.string()),
  ambiguities: z.array(z.string()),
  contradictions: z.array(z.string()),
  clarification_questions: z.array(z.string()),
});
export type StructuredBriefDraft = z.infer<typeof StructuredBriefDraftSchema>;

export const STRUCTURED_BRIEF_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "summary",
    "deliverables",
    "constraints",
    "exclusions",
    "missing_information",
    "ambiguities",
    "contradictions",
    "clarification_questions",
  ],
  properties: {
    summary: { type: "string" },
    deliverables: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "id",
          "title",
          "description",
          "quantity",
          "file_formats",
          "dimensions_or_specs",
          "deadline",
          "acceptance_criteria",
          "source_reference",
          "origin",
        ],
        properties: {
          id: { type: "string" },
          title: { type: "string" },
          description: { type: "string" },
          quantity: { type: ["string", "null"] },
          file_formats: { type: ["string", "null"] },
          dimensions_or_specs: { type: ["string", "null"] },
          deadline: { type: ["string", "null"] },
          acceptance_criteria: { type: ["string", "null"] },
          source_reference: { type: ["string", "null"] },
          origin: {
            type: "string",
            enum: ["user_fact", "ai_suggestion", "unconfirmed_assumption"],
          },
        },
      },
    },
    constraints: { type: "array", items: { type: "string" } },
    exclusions: { type: "array", items: { type: "string" } },
    missing_information: { type: "array", items: { type: "string" } },
    ambiguities: { type: "array", items: { type: "string" } },
    contradictions: { type: "array", items: { type: "string" } },
    clarification_questions: { type: "array", items: { type: "string" } },
  },
} as const;

// --- Capability B: Requirement Checker ---
export const RequirementCheckSchema = z.object({
  overall_note: z.string(),
  findings: z.array(
    z.object({
      finding_type: z.enum([
        "missing_information",
        "ambiguous_wording",
        "contradiction",
        "unclear_deliverable",
        "missing_format",
        "unclear_quantity",
        "unclear_deadline",
        "missing_acceptance_criteria",
        "conflicting_constraint",
        "unclear_exclusion",
      ]),
      requirement_reference: z.string().nullable(),
      explanation: z.string(),
      why_clarification_helps: z.string(),
      suggested_question: z.string(),
      suggested_resolution: z.string().nullable(),
    })
  ),
});
export type RequirementCheckResult = z.infer<typeof RequirementCheckSchema>;

export const REQUIREMENT_CHECK_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["overall_note", "findings"],
  properties: {
    overall_note: { type: "string" },
    findings: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "finding_type",
          "requirement_reference",
          "explanation",
          "why_clarification_helps",
          "suggested_question",
          "suggested_resolution",
        ],
        properties: {
          finding_type: {
            type: "string",
            enum: [
              "missing_information",
              "ambiguous_wording",
              "contradiction",
              "unclear_deliverable",
              "missing_format",
              "unclear_quantity",
              "unclear_deadline",
              "missing_acceptance_criteria",
              "conflicting_constraint",
              "unclear_exclusion",
            ],
          },
          requirement_reference: { type: ["string", "null"] },
          explanation: { type: "string" },
          why_clarification_helps: { type: "string" },
          suggested_question: { type: "string" },
          suggested_resolution: { type: ["string", "null"] },
        },
      },
    },
  },
} as const;

// --- Capability C: Scope Intelligence ---
export const ScopeComparisonSchema = z.object({
  suggested_classification: z.enum([
    "potentially_included",
    "potentially_additional",
    "requires_clarification",
  ]),
  explanation: z.string(),
  relevant_approved_requirements: z.array(z.string()),
  relevant_new_request_parts: z.array(z.string()),
  matched_requirement_refs: z.array(z.string()),
  potentially_changed_refs: z.array(z.string()),
  missing_information: z.array(z.string()),
  clarification_questions: z.array(z.string()),
  potential_impact_areas: z.array(z.string()),
  suggested_professional_response: z.string(),
});
export type ScopeComparisonResult = z.infer<typeof ScopeComparisonSchema>;

export const SCOPE_COMPARISON_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "suggested_classification",
    "explanation",
    "relevant_approved_requirements",
    "relevant_new_request_parts",
    "matched_requirement_refs",
    "potentially_changed_refs",
    "missing_information",
    "clarification_questions",
    "potential_impact_areas",
    "suggested_professional_response",
  ],
  properties: {
    suggested_classification: {
      type: "string",
      enum: ["potentially_included", "potentially_additional", "requires_clarification"],
    },
    explanation: { type: "string" },
    relevant_approved_requirements: { type: "array", items: { type: "string" } },
    relevant_new_request_parts: { type: "array", items: { type: "string" } },
    matched_requirement_refs: { type: "array", items: { type: "string" } },
    potentially_changed_refs: { type: "array", items: { type: "string" } },
    missing_information: { type: "array", items: { type: "string" } },
    clarification_questions: { type: "array", items: { type: "string" } },
    potential_impact_areas: { type: "array", items: { type: "string" } },
    suggested_professional_response: { type: "string" },
  },
} as const;
