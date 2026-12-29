import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { safeHttpUrl, formatDuration, shortHash } from "../src/lib/utils.ts";
import { checkRateLimit } from "../src/lib/sarvam/rate-limit.ts";
import {
  DictateResultSchema,
  ScopeComparisonSchema,
  StructuredBriefDraftSchema,
  RequirementCheckSchema,
} from "../src/lib/sarvam/schemas.ts";
import { createProjectSchema, feedbackSchema, signUpSchema } from "../src/lib/validation.ts";

test("safeHttpUrl blocks javascript/data/vbscript XSS URIs", () => {
  assert.equal(safeHttpUrl("javascript:alert(1)"), null);
  assert.equal(safeHttpUrl("JAVASCRIPT:alert(1)"), null);
  assert.equal(safeHttpUrl("data:text/html,<script>alert(1)</script>"), null);
  assert.equal(safeHttpUrl("vbscript:msgbox(1)"), null);
  assert.equal(safeHttpUrl("not-a-url"), null);
  assert.equal(safeHttpUrl("https://example.com/file.pdf"), "https://example.com/file.pdf");
  assert.equal(safeHttpUrl("http://localhost:3000/preview"), "http://localhost:3000/preview");
});

test("rate limiter enforces sliding window cap", () => {
  const key = `qa-test-${Date.now()}`;
  assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
  assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
  const third = checkRateLimit(key, 2, 60_000);
  assert.equal(third.allowed, false);
  assert.ok(third.retryAfterSec >= 1);
});

test("DictateResultSchema accepts normal and degraded fallback responses", () => {
  assert.equal(
    DictateResultSchema.safeParse({
      transcript: "raw um speech",
      text: "Clean speech.",
      model: "dictate-v1",
      degraded: null,
    }).success,
    true
  );
  assert.equal(
    DictateResultSchema.safeParse({
      transcript: "raw speech",
      text: "raw speech",
      degraded: "refinement_timeout",
    }).success,
    true
  );
  assert.equal(DictateResultSchema.safeParse({ transcript: 123 }).success, false);
});

test("ScopeComparisonSchema enforces exact 3-value classification enum", () => {
  const valid = {
    suggested_classification: "potentially_additional",
    explanation: "New social templates are excluded from Baseline v1.0.",
    relevant_approved_requirements: ["REQ-01"],
    relevant_new_request_parts: ["6 Instagram carousels"],
    matched_requirement_refs: [],
    potentially_changed_refs: [],
    missing_information: ["Figma vs Canva format"],
    clarification_questions: ["Which tool format is preferred?"],
    potential_impact_areas: ["Deliverable count"],
    suggested_professional_response: "Happy to review adding these as a separate update.",
  };
  assert.equal(ScopeComparisonSchema.safeParse(valid).success, true);
  assert.equal(
    ScopeComparisonSchema.safeParse({ ...valid, suggested_classification: "auto_approved_paid" }).success,
    false
  );
});

test("StructuredBriefDraftSchema enforces origin labels", () => {
  const ok = StructuredBriefDraftSchema.safeParse({
    summary: "Short summary",
    deliverables: [
      {
        id: "REQ-01",
        title: "Logo suite",
        description: "Primary wordmark",
        quantity: null,
        file_formats: "SVG",
        dimensions_or_specs: null,
        deadline: null,
        acceptance_criteria: null,
        source_reference: "Brief note",
        origin: "user_fact",
      },
    ],
    constraints: [],
    exclusions: [],
    missing_information: ["Target deadline not provided"],
    ambiguities: [],
    contradictions: [],
    clarification_questions: ["When do you need final files?"],
  });
  assert.equal(ok.success, true);
});

test("RequirementCheckSchema validates finding types", () => {
  assert.equal(
    RequirementCheckSchema.safeParse({
      overall_note: "Looks clear overall.",
      findings: [
        {
          finding_type: "missing_format",
          requirement_reference: "REQ-01",
          explanation: "Export format is omitted.",
          why_clarification_helps: "Prevents rework at delivery.",
          suggested_question: "Should we export PNG, SVG, or both?",
          suggested_resolution: null,
        },
      ],
    }).success,
    true
  );
});

test("Zod form schemas enforce invite email, feedback length and password match", () => {
  assert.equal(
    createProjectSchema.safeParse({
      title: "Brand Kit",
      type: "Brand Identity",
      description: "Clean modern visual identity refresh.",
      targetDueDate: "2027-01-15",
      includedRevisionRounds: 2,
      briefOwner: "collaborative",
      inviteClientNow: true,
      clientName: "Ananya",
      clientEmail: "bad-email",
    }).success,
    false
  );
  assert.equal(feedbackSchema.safeParse({ kind: "correction", body: "ok" }).success, false);
  assert.equal(
    signUpSchema.safeParse({
      role: "pro",
      name: "Maya",
      email: "maya@example.com",
      password: "password123",
      confirmPassword: "mismatch123",
      acceptedTerms: true,
    }).success,
    false
  );
});

test("Utility helpers are deterministic", () => {
  assert.equal(formatDuration(78), "1:18");
  assert.equal(shortHash("REQ-01"), shortHash("REQ-01"));
  assert.notEqual(shortHash("REQ-01"), shortHash("REQ-02"));
});

test("SQL migrations enforce RLS on every public table and zero using(true)", () => {
  const migDir = path.join(process.cwd(), "supabase/migrations");
  const sql = fs
    .readdirSync(migDir)
    .filter((f) => f.endsWith(".sql"))
    .sort()
    .map((f) => fs.readFileSync(path.join(migDir, f), "utf8"))
    .join("\n");

  const tables = [...sql.matchAll(/create table if not exists public\.(\w+)/gi)].map((m) => m[1]);
  assert.ok(tables.length >= 18, `Expected >=18 tables, found ${tables.length}`);
  for (const t of tables) {
    assert.ok(
      sql.includes(`alter table public.${t} enable row level security`),
      `Missing ENABLE ROW LEVEL SECURITY on public.${t}`
    );
  }
  assert.equal(/using\s*\(\s*true\s*\)/i.test(sql), false, "Found unsafe USING (true) RLS policy");
  const secDefBlocks = sql.split(/security definer/gi).slice(1);
  for (const block of secDefBlocks) {
    assert.ok(
      block.slice(0, 120).includes("set search_path = public, pg_temp"),
      "Found SECURITY DEFINER function without locked search_path"
    );
  }
});
