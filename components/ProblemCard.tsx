import React from "react";
import { CONCEPT_ARRAY, CONCEPT_TARGET, LEARNING_NOTES } from "@/lib/concept";
import { ArrayStrip } from "./ArrayStrip";

interface ProblemCardProps {
  mirrorSlot?: React.ReactNode;
}

export function ProblemCard({ mirrorSlot }: ProblemCardProps) {
  return (
    <>
      {/* Mobile sticky bar: keeps array and target visible at all times */}
      <div className="sticky top-0 z-20 mb-3 pen-border rounded-md bg-[#FFFDF7] p-3 lg:hidden">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-[#4A5468]">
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
      <aside className="pen-border rounded-md bg-[#FFFDF7] p-4 h-fit lg:sticky lg:top-4">
        <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-[#4A5468]">
          Practice problem · always visible
        </div>
        <h2 className="font-serif text-lg font-bold text-[#1C2433] mb-3">
          Find{" "}
          <span className="rounded bg-[#F2B705] px-1.5 py-0.5 font-mono">
            {CONCEPT_TARGET}
          </span>{" "}
          in this sorted array
        </h2>

        <div className="hidden lg:block">
          <ArrayStrip array={CONCEPT_ARRAY} target={CONCEPT_TARGET} />
        </div>

        <div className="mt-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-[#4A5468] mb-1.5">
            Your answer should include
          </div>
          <ol className="list-decimal pl-5 text-sm space-y-1 text-[#1C2433]">
            {LEARNING_NOTES.checklist.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ol>
        </div>

        <details className="mt-4 border-t-[1.5px] border-dashed border-[#1C2433]/35 pt-3">
          <summary className="cursor-pointer text-xs font-semibold uppercase tracking-wide text-[#1C2433] py-1">
            Concept Card quick notes
          </summary>
          <div className="mt-2 space-y-2 text-xs leading-relaxed text-[#4A5468]">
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

        {mirrorSlot && (
          <div className="mt-4 border-t-[1.5px] border-dashed border-[#1C2433]/35 pt-3">
            {mirrorSlot}
          </div>
        )}
      </aside>
    </>
  );
}
