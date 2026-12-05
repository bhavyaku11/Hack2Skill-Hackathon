import React from "react";
import type { TranscriptEntry } from "@/lib/types";
import { MathText } from "./MathFormula";

interface MessageNoteProps {
  entry: TranscriptEntry;
  hintNumber?: number;
  turnNumber?: number;
}

export function MessageNote({
  entry,
  hintNumber,
  turnNumber,
}: MessageNoteProps) {
  if (entry.role === "learner") {
    return (
      <div className="ml-auto max-w-[88%] pen-border rounded-md bg-[#EEF4F3] p-3 text-sm sm:text-[15px] text-[#1C2433]">
        <div className="mb-1 text-xs font-semibold text-[#4A5468]">
          You {turnNumber ? `· Turn ${turnNumber}` : ""}
        </div>
        <p className="whitespace-pre-wrap leading-relaxed">{entry.text}</p>
      </div>
    );
  }

  if (entry.kind === "hint_1" || entry.kind === "hint_2") {
    const num = entry.kind === "hint_1" ? 1 : 2;
    const toneLabel = num === 1 ? "nudge" : "narrower";
    return (
      <div className="rounded-r-md border-y-[1.5px] border-r-[1.5px] border-[#1C2433]/25 border-l-[5px] border-l-[#F2B705] bg-[#FFF8DD] p-3 text-sm sm:text-[15px] text-[#1C2433]">
        <div className="mb-1 text-xs font-bold text-[#1C2433]">
          Hint {hintNumber ?? num} of 2 · {toneLabel}
        </div>
        <p className="whitespace-pre-wrap leading-relaxed">
          <MathText text={entry.text} />
        </p>
      </div>
    );
  }

  if (entry.kind === "clarify") {
    return (
      <div className="rounded-r-md border-y-[1.5px] border-r-[1.5px] border-[#1C2433]/20 border-l-[5px] border-l-[#8A93A6] bg-[#F1F1EE] p-3 text-sm sm:text-[15px] text-[#1C2433]">
        <div className="mb-1 text-xs font-bold text-[#4A5468]">
          Quick question · doesn&apos;t use a hint
        </div>
        <p className="whitespace-pre-wrap leading-relaxed">
          <MathText text={entry.text} />
        </p>
      </div>
    );
  }

  if (entry.kind === "redirect") {
    return (
      <div className="rounded-md border-[1.5px] border-dashed border-[#1C2433]/60 bg-[#FAF8F2] p-3 text-sm sm:text-[15px] text-[#1C2433]">
        <div className="mb-1 text-xs font-bold text-[#4A5468]">
          Redirect · back to the problem
        </div>
        <p className="whitespace-pre-wrap leading-relaxed">
          <MathText text={entry.text} />
        </p>
      </div>
    );
  }

  if (entry.kind === "reveal") {
    return (
      <div className="rounded-r-md border-y-[1.5px] border-r-[1.5px] border-[#1C2433]/30 border-l-[5px] border-l-[#B4471B] bg-[#FFF4EE] p-3 text-sm sm:text-[15px] text-[#1C2433]">
        <div className="mb-1 text-xs font-bold text-[#B4471B]">
          Worked reference solution
        </div>
        <p className="whitespace-pre-wrap leading-relaxed">
          <MathText text={entry.text} />
        </p>
      </div>
    );
  }

  if (entry.kind === "summary") {
    return (
      <div className="rounded-r-md border-y-[1.5px] border-r-[1.5px] border-[#1C2433]/30 border-l-[5px] border-l-[#2F6B3A] bg-[#EFF7F0] p-3 text-sm sm:text-[15px] text-[#1C2433]">
        <div className="mb-1 text-xs font-bold text-[#2F6B3A]">
          Midpoint · Run summary
        </div>
        <p className="whitespace-pre-wrap leading-relaxed">
          <MathText text={entry.text} />
        </p>
      </div>
    );
  }

  return (
    <div className="text-sm sm:text-[15px] text-[#1C2433]">
      <div className="mb-1 text-xs font-semibold text-[#4A5468]">
        Midpoint
      </div>
      <p className="whitespace-pre-wrap leading-relaxed">{entry.text}</p>
    </div>
  );
}
