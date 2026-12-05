import React from "react";
import { CONCEPT_ARRAY, CONCEPT_TARGET, LEARNING_NOTES } from "@/lib/concept";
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

export function ProblemCard({
  hasSubmitted = false,
  mirrorSlot,
}: ProblemCardProps) {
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

        <details className="border-t-[1.5px] border-dashed border-[#1C2433]/30 pt-3.5">
          <summary className="cursor-pointer text-xs font-semibold text-[#1C2433] py-1">
            New to Binary Search? Read quick rules
          </summary>
          <div className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#4A5468]">
            <p>{LEARNING_NOTES.whatIs}</p>
            <ol className="list-decimal pl-4 space-y-1 text-[#1C2433]">
              {LEARNING_NOTES.steps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
            <ul className="list-disc pl-4 space-y-0.5">
              {LEARNING_NOTES.importantPoints.map((pt, i) => (
                <li key={i}>{pt}</li>
              ))}
            </ul>
          </div>
        </details>

        {hasSubmitted && mirrorSlot && (
          <div className="border-t-[1.5px] border-dashed border-[#1C2433]/30 pt-3.5">
            {mirrorSlot}
          </div>
        )}
      </aside>
    </>
  );
}
