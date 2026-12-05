import { z } from "zod";

export const INTENT_VALUES = [
  "attempt",
  "help",
  "solution_request",
  "off_topic",
  "injection",
  "empty",
] as const;

export const IntentSchema = z.enum(INTENT_VALUES);
export type Intent = z.infer<typeof IntentSchema>;

export const MISCONCEPTION_VALUES = [
  "linear_scan",
  "wrong_mid_formula",
  "off_by_one_update",
  "wrong_direction",
  "one_based_indexing",
  "value_index_confusion",
  "count_confusion",
  "unsorted_assumption",
] as const;

export const MisconceptionSchema = z.enum(MISCONCEPTION_VALUES);
export type Misconception = z.infer<typeof MisconceptionSchema>;

export const GAP_CODE_VALUES = [
  "missing_initial_bounds",
  "wrong_first_mid",
  "missing_first_update",
  "wrong_second_mid",
  "missing_second_update",
  "wrong_third_mid",
  "wrong_final_index",
  "wrong_count",
] as const;

export const GapCodeSchema = z.enum(GAP_CODE_VALUES);
export type GapCode = z.infer<typeof GapCodeSchema>;

export const UNDERSTANDING_LABELS = [
  "Demonstrated Understanding",
  "Developing",
  "Getting Started",
] as const;

export const UnderstandingLabelSchema = z.enum(UNDERSTANDING_LABELS);
export type UnderstandingLabel = z.infer<typeof UnderstandingLabelSchema>;

export const TUTOR_ACTIONS = [
  "HINT_1",
  "HINT_2",
  "CLARIFY",
  "REDIRECT",
  "REVEAL",
  "SUMMARY",
] as const;

export const TutorActionSchema = z.enum(TUTOR_ACTIONS);
export type TutorAction = z.infer<typeof TutorActionSchema>;

export const NEXT_STEP_IDS = [
  "trace_absent_target",
  "edge_empty_array",
  "edge_single_element",
  "revisit_mid_formula",
  "revisit_boundary_updates",
  "why_sorted_required",
  "count_inspections",
  "try_coding_extension",
] as const;

export const NextStepIdSchema = z.enum(NEXT_STEP_IDS);
export type NextStepId = z.infer<typeof NextStepIdSchema>;

export const LearnerClaimsSchema = z.object({
  initialLow: z.number().int().nullable(),
  initialHigh: z.number().int().nullable(),
  mids: z.array(z.number().int()),
  midValues: z.array(z.number().int()),
  lowUpdates: z.array(z.number().int()),
  highUpdates: z.array(z.number().int()),
  finalIndex: z.number().int().nullable(),
  inspectedCount: z.number().int().nullable(),
});

export type LearnerClaims = z.infer<typeof LearnerClaimsSchema>;

export const AnalystOutputSchema = z.object({
  intent: IntentSchema,
  needsClarification: z.boolean(),
  claims: LearnerClaimsSchema,
  misconceptions: z.array(MisconceptionSchema),
});

export type AnalystOutput = z.infer<typeof AnalystOutputSchema>;

export const TutorMessageOutputSchema = z.object({
  message: z.string().min(1),
});

export type TutorMessageOutput = z.infer<typeof TutorMessageOutputSchema>;

export interface TraceStep {
  iter: number;
  low: number;
  high: number;
  mid: number;
  value: number;
  decision: string;
  nextLow: number;
  nextHigh: number;
  found: boolean;
}

export interface BinarySearchTraceResult {
  steps: TraceStep[];
  foundIndex: number;
  inspected: number;
  found: boolean;
}

export interface GradeResult {
  correct: boolean;
  evidenceOk: boolean;
  verifiedClaims: LearnerClaims;
  matchedSteps: string[];
  gaps: GapCode[];
  misconceptions: Misconception[];
}

export const TranscriptEntrySchema = z.object({
  role: z.enum(["tutor", "learner"]),
  text: z.string(),
  kind: z.enum([
    "intro",
    "attempt",
    "hint_1",
    "hint_2",
    "clarify",
    "redirect",
    "reveal",
    "summary",
  ]),
});

export type TranscriptEntry = z.infer<typeof TranscriptEntrySchema>;

export const RunStateSchema = z.object({
  runId: z.string().min(1),
  turn: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  hintsGiven: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  clarificationUsed: z.boolean(),
  status: z.enum(["active", "ended"]),
  endReason: z
    .enum(["correct", "solution_requested", "out_of_turns"])
    .optional(),
  label: UnderstandingLabelSchema.optional(),
  nextStep: NextStepIdSchema.optional(),
  claims: LearnerClaimsSchema,
  learnerTexts: z.array(z.string()),
  hintsHistory: z.array(z.string()),
  transcript: z.array(TranscriptEntrySchema),
});

export type RunState = z.infer<typeof RunStateSchema>;

export interface ReasoningTrace {
  intent: Intent;
  matchedSteps: string[];
  primaryGap: GapCode | null;
  misconceptions: Misconception[];
  action: TutorAction;
  turn: number;
  hintsGiven: number;
  clarificationUsed: boolean;
  leakCheckPassed: boolean;
  fallbackMode: boolean;
  evidenceOk: boolean;
}

export interface SummaryData {
  label: UnderstandingLabel;
  reason: string;
  nextStepId: NextStepId;
  nextStepTitle: string;
  nextStepPrompt: string;
  referenceSteps: TraceStep[];
  foundIndex: number;
  inspected: number;
}

export interface TutorResponsePayload {
  stateToken: string;
  stateSummary: {
    runId: string;
    turn: number;
    maxTurns: 3;
    hintsGiven: number;
    maxHints: number;
    clarificationUsed: boolean;
    status: "active" | "ended";
    endReason?: "correct" | "solution_requested" | "out_of_turns";
  };
  transcript: TranscriptEntry[];
  tutorMessage: string;
  action: TutorAction | "INTRO";
  reasoning: ReasoningTrace | null;
  mirrorClaims: LearnerClaims;
  summaryData: SummaryData | null;
  fallbackMode: boolean;
}
