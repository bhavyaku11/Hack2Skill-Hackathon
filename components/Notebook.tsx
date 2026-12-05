import React from "react";
import type { TranscriptEntry } from "@/lib/types";
import { MessageNote } from "./MessageNote";

interface NotebookProps {
  transcript: TranscriptEntry[];
  loading: boolean;
  loadingText?: string;
  composerSlot: React.ReactNode;
}

export function Notebook({
  transcript,
  loading,
  loadingText = "Midpoint is reading your trace…",
  composerSlot,
}: NotebookProps) {
  let learnerTurns = 0;
  let hints = 0;

  return (
    <main className="pen-border rounded-md bg-[#FFFDF7] p-4 sm:p-5 flex flex-col min-h-[280px] sm:min-h-[340px]">
      <div
        className="flex-1 space-y-4"
        aria-live="polite"
        aria-relevant="additions"
      >
        {transcript.map((entry, idx) => {
          let turnNumber: number | undefined;
          let hintNumber: number | undefined;
          if (entry.role === "learner") {
            learnerTurns += 1;
            turnNumber = learnerTurns;
          }
          if (entry.kind === "hint_1" || entry.kind === "hint_2") {
            hints += 1;
            hintNumber = hints;
          }
          return (
            <MessageNote
              key={idx}
              entry={entry}
              turnNumber={turnNumber}
              hintNumber={hintNumber}
            />
          );
        })}

        {loading && (
          <div
            role="status"
            aria-busy="true"
            className="flex items-center gap-2 text-xs font-medium text-[#4A5468]"
          >
            <span className="font-mono" aria-hidden="true">…</span>
            <span>{loadingText}</span>
          </div>
        )}
      </div>

      <div className="mt-5 border-t-[1.5px] border-[#1C2433] pt-3">
        {composerSlot}
      </div>
    </main>
  );
}
