"use client";

import React, { useState } from "react";
import { CONCEPT_ARRAY, CONCEPT_TARGET } from "@/lib/concept";
import { ArrayStrip } from "./ArrayStrip";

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

export function ProblemCard({
  hasSubmitted = false,
  mirrorSlot,
}: ProblemCardProps) {
  const [rulesOpen, setRulesOpen] = useState(false);

  return (
    <>
      {/* Mobile sticky bar: keeps array and target visible at all times */}
      <div className="sticky top-0 z-20 mb-3 pen-border rounded-md bg-[#FFFDF7] p-3 lg:hidden">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#4A5468]">
            Practice problem
          </span>
          <span className="text-sm font-bold text-[#1C2433]">
            Target:{" "}
            <span className="rounded bg-[#F2B705] px-1.5 py-0.5 font-mono">
              {CONCEPT_TARGET}
            </span>
          </span>
        </div>
        <ArrayStrip array={CONCEPT_ARRAY} target={CONCEPT_TARGET} compact />
      </div>

      {/* Desktop pinned card + full details */}
      <aside className="pen-border rounded-md bg-[#FFFDF7] p-5 h-fit space-y-4 lg:sticky lg:top-4">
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

          <div className="hidden lg:block">
            <ArrayStrip array={CONCEPT_ARRAY} target={CONCEPT_TARGET} compact />
          </div>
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
            aria-controls="binary-search-quick-rules"
            onClick={() => setRulesOpen((open) => !open)}
            className="w-full min-h-[40px] cursor-pointer select-none flex items-center justify-between gap-2 rounded border border-[#1C2433]/35 bg-[#FAF8F2] px-3 py-2 text-left text-xs font-semibold text-[#1C2433] hover:bg-[#F1EDE0]"
          >
            <span>New to Binary Search? Quick rules</span>
            <span className="font-mono text-[#4A5468]" aria-hidden="true">
              {rulesOpen ? "Hide ▾" : "Show ▸"}
            </span>
          </button>

          {rulesOpen && (
            <div
              id="binary-search-quick-rules"
              className="mt-3 space-y-3 text-xs sm:text-[13px] leading-relaxed text-[#1C2433]"
            >
              <p className="text-[#4A5468]">
                Start with <span className="font-mono font-semibold text-[#0F766E]">low = 0</span> and{" "}
                <span className="font-mono font-semibold text-[#B4471B]">high = last index</span>.
                Each step splits the sorted range in half.
              </p>

              <div className="rounded border border-[#1C2433]/25 bg-[#FFF8DD] px-2.5 py-2 font-mono text-xs font-semibold text-[#1C2433]">
                mid = floor((low + high) / 2)
              </div>

              <div className="space-y-1.5 rounded border border-[#1C2433]/20 bg-[#FAF8F2] p-2.5 font-mono text-xs">
                <div className="flex items-center justify-between gap-2 whitespace-nowrap">
                  <span>arr[mid] == target</span>
                  <span className="font-sans font-semibold text-[#2F6B3A]">
                    Target found
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 whitespace-nowrap">
                  <span>arr[mid] &lt; target</span>
                  <span className="font-semibold text-[#0F766E]">
                    low = mid + 1 <span className="font-sans font-normal">(right)</span>
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 whitespace-nowrap">
                  <span>arr[mid] &gt; target</span>
                  <span className="font-semibold text-[#B4471B]">
                    high = mid - 1 <span className="font-sans font-normal">(left)</span>
                  </span>
                </div>
              </div>

              <p className="text-xs text-[#4A5468]">
                Repeat while <span className="font-mono text-[#1C2433]">low &lt;= high</span>.
                If <span className="font-mono text-[#1C2433]">low &gt; high</span>, target is absent.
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
