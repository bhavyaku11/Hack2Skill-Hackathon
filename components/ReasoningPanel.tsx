import React from "react";
import { GAP_DESCRIPTIONS, MISCONCEPTION_LABELS } from "@/lib/concept";
import type { ReasoningTrace } from "@/lib/types";

interface ReasoningPanelProps {
  reasoning: ReasoningTrace | null;
}

function ReasoningBody({ reasoning }: ReasoningPanelProps) {
  if (!reasoning) {
    return (
      <p className="text-sm text-[#4A5468]">
        Submit your first explanation to inspect how Midpoint extracts your trace, checks it against Binary Search, and chooses a Socratic response.
      </p>
    );
  }

  return (
    <dl className="space-y-2.5 text-sm">
      <div>
        <dt className="text-xs font-semibold uppercase tracking-wide text-[#4A5468]">
          Intent
        </dt>
        <dd className="font-mono text-[#1C2433]">{reasoning.intent}</dd>
      </div>

      <div>
        <dt className="text-xs font-semibold uppercase tracking-wide text-[#4A5468]">
          Matched so far
        </dt>
        <dd className="text-[#1C2433]">
          {reasoning.matchedSteps.length > 0
            ? reasoning.matchedSteps.join(" · ")
            : "No reference steps matched yet"}
        </dd>
      </div>

      <div>
        <dt className="text-xs font-semibold uppercase tracking-wide text-[#4A5468]">
          First gap
        </dt>
        <dd className="font-semibold text-[#1C2433]">
          {reasoning.primaryGap
            ? GAP_DESCRIPTIONS[reasoning.primaryGap]
            : "None — trace complete"}
        </dd>
      </div>

      <div>
        <dt className="text-xs font-semibold uppercase tracking-wide text-[#4A5468]">
          Misconception detected
        </dt>
        <dd className="text-[#1C2433]">
          {reasoning.misconceptions.length > 0
            ? reasoning.misconceptions
                .map((m) => MISCONCEPTION_LABELS[m])
                .join("; ")
            : "None detected"}
        </dd>
      </div>

      <div>
        <dt className="text-xs font-semibold uppercase tracking-wide text-[#4A5468]">
          Decision (by code FSM)
        </dt>
        <dd className="font-mono text-[#1C2433]">
          {reasoning.action} · turn {reasoning.turn}/3 · hints{" "}
          {reasoning.hintsGiven}/{reasoning.clarificationUsed ? 1 : 2}
        </dd>
      </div>

      <div className="flex flex-wrap gap-3 pt-1">
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-[#4A5468]">
            Answer-leak firewall
          </dt>
          <dd className="font-semibold text-[#2F6B3A]">
            {reasoning.leakCheckPassed ? "✓ passed" : "⚠ guarded"}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-[#4A5468]">
            Evidence check
          </dt>
          <dd
            className={`font-semibold ${
              reasoning.evidenceOk ? "text-[#2F6B3A]" : "text-[#B4471B]"
            }`}
          >
            {reasoning.evidenceOk ? "✓ grounded in text" : "⚠ unverified stripped"}
          </dd>
        </div>
      </div>
    </dl>
  );
}

export function ReasoningPanel({ reasoning }: ReasoningPanelProps) {
  return (
    <aside className="pen-border rounded-md bg-[#FFFDF7] p-4 h-fit">
      {/* Collapsible on mobile, open by default on lg */}
      <details open className="group">
        <summary className="cursor-pointer list-none flex items-center justify-between gap-2 pb-2">
          <h2 className="font-serif text-lg font-bold text-[#1C2433]">
            Tutor&apos;s reasoning
          </h2>
          <span className="text-xs font-mono text-[#4A5468] lg:hidden">
            toggle
          </span>
        </summary>
        <div className="pt-1">
          <ReasoningBody reasoning={reasoning} />
          <p className="mt-3 border-t-[1.5px] border-dashed border-[#1C2433]/25 pt-2.5 text-xs text-[#4A5468]">
            Correctness and limits are enforced in code against the real Binary Search trace — never left to the LLM&apos;s opinion.
          </p>
        </div>
      </details>
    </aside>
  );
}
