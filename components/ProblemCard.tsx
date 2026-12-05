"use client";

import React, { useState } from "react";
import { CONCEPT_ARRAY, CONCEPT_TARGET } from "@/lib/concept";
import { ArrayStrip } from "./ArrayStrip";
import { MidFormulaEquation } from "./MathFormula";

interface ProblemCardProps {
  hasSubmitted?: boolean;
  mirrorSlot?: React.ReactNode;
}

const SIMPLE_CHECKLIST = [
  "Initial low and high",
  "Each mid index and array value",
  "How low or high updates",
  "Final index where 31 is found",
  "Total middle elements inspected",
];

const KEY_FACTS = [
  "Sorted ascending",
  "0-based indexing",
  "Distinct elements",
  "O(log n) time",
  "O(1) space",
];

function QuickRulesBody({ id }: { id: string }) {
  return (
    <div
      id={id}
      className="mt-3 space-y-3 text-xs sm:text-[13px] leading-relaxed text-[#1C2433]"
    >
      <p className="text-[#4A5468]">
        Start with{" "}
        <span className="font-serif italic font-semibold text-[#0F766E]">
          low = 0
        </span>{" "}
        and{" "}
        <span className="font-serif italic font-semibold text-[#B4471B]">
          high = n − 1
        </span>
        . Each step splits the sorted range in half.
      </p>

      <div className="flex justify-center rounded border border-[#1C2433]/25 bg-[#FFF8DD] px-3 py-2.5 text-base text-[#1C2433]">
        <MidFormulaEquation />
      </div>

      <div className="space-y-1.5 rounded border border-[#1C2433]/20 bg-[#FAF8F2] p-2.5 font-serif text-[13px]">
        <div className="flex items-center justify-between gap-2 whitespace-nowrap">
          <span>
            <span className="italic">arr</span>[
            <span className="italic">mid</span>] ={" "}
            <span className="italic">target</span>
          </span>
          <span className="font-sans text-xs font-semibold text-[#2F6B3A]">
            Target found
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 whitespace-nowrap">
          <span>
            <span className="italic">arr</span>[
            <span className="italic">mid</span>] &lt;{" "}
            <span className="italic">target</span>
          </span>
          <span className="font-semibold text-[#0F766E]">
            <span className="italic">low = mid</span> + 1{" "}
            <span className="font-sans text-xs font-normal">(right)</span>
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 whitespace-nowrap">
          <span>
            <span className="italic">arr</span>[
            <span className="italic">mid</span>] &gt;{" "}
            <span className="italic">target</span>
          </span>
          <span className="font-semibold text-[#B4471B]">
            <span className="italic">high = mid</span> − 1{" "}
            <span className="font-sans text-xs font-normal">(left)</span>
          </span>
        </div>
      </div>

      <p className="text-xs text-[#4A5468]">
        Repeat while{" "}
        <span className="font-serif italic text-sm text-[#1C2433]">
          low ≤ high
        </span>
        . If{" "}
        <span className="font-serif italic text-sm text-[#1C2433]">
          low &gt; high
        </span>
        , target is absent.
      </p>

      <div className="flex flex-wrap gap-1.5">
        {KEY_FACTS.map((fact) => (
          <span
            key={fact}
            className="rounded border border-[#1C2433]/20 bg-[#FAF8F2] px-2 py-0.5 text-xs text-[#4A5468]"
          >
            {fact}
          </span>
        ))}
      </div>
    </div>
  );
}

export function ProblemCard({
  hasSubmitted = false,
  mirrorSlot,
}: ProblemCardProps) {
  const [checklistOpen, setChecklistOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);

  return (
    <>
      {/* Mobile compact card (replaces full desktop aside on <lg screens) */}
      <aside
        aria-label="Practice problem"
        className="pen-border rounded-md bg-[#FFFDF7] p-3.5 space-y-2.5 lg:hidden"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#4A5468]">
            Practice problem · 0-indexed
          </span>
          <span className="text-sm font-bold text-[#1C2433]">
            Target:{" "}
            <span className="rounded bg-[#F2B705] px-1.5 py-0.5 font-mono">
              {CONCEPT_TARGET}
            </span>
          </span>
        </div>

        <ArrayStrip array={CONCEPT_ARRAY} target={CONCEPT_TARGET} compact />

        <div className="grid grid-cols-2 gap-2 pt-0.5">
          <button
            type="button"
            aria-expanded={checklistOpen}
            aria-controls="mobile-what-to-include"
            onClick={() => setChecklistOpen((open) => !open)}
            className="min-h-[38px] cursor-pointer select-none flex items-center justify-between gap-1.5 rounded border border-[#1C2433]/35 bg-[#FAF8F2] px-2.5 py-1.5 text-left text-xs font-semibold text-[#1C2433] hover:bg-[#F1EDE0]"
          >
            <span>What to include</span>
            <span className="font-mono text-[#4A5468]" aria-hidden="true">
              {checklistOpen ? "▾" : "▸"}
            </span>
          </button>

          <button
            type="button"
            aria-expanded={rulesOpen}
            aria-controls="binary-search-quick-rules-mobile"
            onClick={() => setRulesOpen((open) => !open)}
            className="min-h-[38px] cursor-pointer select-none flex items-center justify-between gap-1.5 rounded border border-[#1C2433]/35 bg-[#FAF8F2] px-2.5 py-1.5 text-left text-xs font-semibold text-[#1C2433] hover:bg-[#F1EDE0]"
          >
            <span>Quick rules</span>
            <span className="font-mono text-[#4A5468]" aria-hidden="true">
              {rulesOpen ? "▾" : "▸"}
            </span>
          </button>
        </div>

        {checklistOpen && (
          <div
            id="mobile-what-to-include"
            className="rounded border border-[#1C2433]/20 bg-[#FAF8F2] px-3 py-2.5"
          >
            <div className="mb-1.5 text-xs font-semibold text-[#4A5468]">
              What to include in your answer
            </div>
            <ol className="list-decimal pl-5 text-xs space-y-1 text-[#1C2433]">
              {SIMPLE_CHECKLIST.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ol>
          </div>
        )}

        {rulesOpen && <QuickRulesBody id="binary-search-quick-rules-mobile" />}

        {hasSubmitted && mirrorSlot && (
          <div className="border-t-[1.5px] border-dashed border-[#1C2433]/30 pt-2.5">
            {mirrorSlot}
          </div>
        )}
      </aside>

      {/* Desktop full card */}
      <aside className="hidden lg:block pen-border rounded-md bg-[#FFFDF7] p-5 h-fit space-y-4">
        <div>
          <div className="mb-1 text-xs font-semibold text-[#4A5468]">
            Practice problem · 0-indexed array
          </div>
          <h2 className="font-serif text-xl font-bold text-[#1C2433] mb-3">
            Find{" "}
            <span className="rounded bg-[#F2B705] px-1.5 py-0.5 font-mono">
              {CONCEPT_TARGET}
            </span>{" "}
            in this sorted array
          </h2>

          <ArrayStrip array={CONCEPT_ARRAY} target={CONCEPT_TARGET} compact />
        </div>

        <div>
          <div className="text-xs font-semibold text-[#4A5468] mb-2">
            What to include in your answer
          </div>
          <ol className="list-decimal pl-5 text-sm space-y-1.5 text-[#1C2433]">
            {SIMPLE_CHECKLIST.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ol>
        </div>

        <div className="border-t-[1.5px] border-dashed border-[#1C2433]/30 pt-3.5">
          <button
            type="button"
            aria-expanded={rulesOpen}
            aria-controls="binary-search-quick-rules-desktop"
            onClick={() => setRulesOpen((open) => !open)}
            className="w-full min-h-[40px] cursor-pointer select-none flex items-center justify-between gap-2 rounded border border-[#1C2433]/35 bg-[#FAF8F2] px-3 py-2 text-left text-xs font-semibold text-[#1C2433] hover:bg-[#F1EDE0]"
          >
            <span>New to Binary Search? Quick rules</span>
            <span className="font-mono text-[#4A5468]" aria-hidden="true">
              {rulesOpen ? "Hide ▾" : "Show ▸"}
            </span>
          </button>

          {rulesOpen && (
            <QuickRulesBody id="binary-search-quick-rules-desktop" />
          )}
        </div>

        {hasSubmitted && mirrorSlot && (
          <div className="border-t-[1.5px] border-dashed border-[#1C2433]/30 pt-3.5">
            {mirrorSlot}
          </div>
        )}
      </aside>
    </>
  );
}
