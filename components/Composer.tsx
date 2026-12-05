"use client";

import React, { useState } from "react";
import { MAX_INPUT_CHARS } from "@/lib/guard";

interface ComposerProps {
  status: "active" | "ended";
  turn: number;
  maxTurns: number;
  loading: boolean;
  onSubmit: (message: string) => void;
  onShowSolution: () => void;
  onNewRun: () => void;
}

export function Composer({
  status,
  turn,
  maxTurns,
  loading,
  onSubmit,
  onShowSolution,
  onNewRun,
}: ComposerProps) {
  const [draft, setDraft] = useState("");
  const [confirmReveal, setConfirmReveal] = useState(false);

  if (status === "ended") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#4A5468]">
          This run is complete. Start a fresh run to test another explanation or scenario.
        </p>
        <button
          type="button"
          onClick={() => {
            setDraft("");
            setConfirmReveal(false);
            onNewRun();
          }}
          disabled={loading}
          className="min-h-[44px] cursor-pointer rounded bg-[#1C2433] px-5 py-2.5 text-sm font-semibold text-[#F7F4EC] hover:bg-[#2C374D] disabled:opacity-60"
        >
          ↻ Start New Run
        </button>
      </div>
    );
  }

  const submitCurrent = () => {
    if (loading) return;
    const text = draft;
    setDraft("");
    setConfirmReveal(false);
    onSubmit(text);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submitCurrent();
      }}
    >
      <label
        htmlFor="learner-explanation"
        className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#4A5468]"
      >
        Your explanation (Turn {Math.min(turn + 1, maxTurns)} of {maxTurns})
      </label>
      <textarea
        id="learner-explanation"
        value={draft}
        onChange={(e) => setDraft(e.target.value.slice(0, MAX_INPUT_CHARS))}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
            e.preventDefault();
            submitCurrent();
          }
        }}
        disabled={loading}
        rows={3}
        maxLength={MAX_INPUT_CHARS}
        placeholder="Explain the initial low/high, each mid and value, how low or high changes, final index, and count… (⌘/Ctrl + Enter to submit)"
        className="w-full pen-border rounded bg-white p-2.5 text-sm sm:text-[15px] text-[#1C2433] placeholder:text-[#4A5468]/70 disabled:bg-[#F1F1EE]"
      />

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            disabled={loading}
            className="min-h-[44px] cursor-pointer rounded bg-[#1C2433] px-4 py-2 text-sm font-semibold text-[#F7F4EC] hover:bg-[#2C374D] disabled:opacity-60"
          >
            Submit answer
          </button>

          {!confirmReveal ? (
            <button
              type="button"
              onClick={() => setConfirmReveal(true)}
              disabled={loading}
              className="min-h-[44px] cursor-pointer pen-border rounded bg-[#FFFDF7] px-4 py-2 text-sm font-medium text-[#1C2433] hover:bg-[#F1EDE0] disabled:opacity-60"
            >
              Show solution
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmReveal(false);
                  onShowSolution();
                }}
                disabled={loading}
                className="min-h-[44px] cursor-pointer pen-border rounded bg-[#FFF4EE] px-3.5 py-2 text-sm font-semibold text-[#B4471B] hover:bg-[#FCE6DA]"
              >
                Confirm reveal (ends run)
              </button>
              <button
                type="button"
                onClick={() => setConfirmReveal(false)}
                disabled={loading}
                className="min-h-[44px] cursor-pointer px-2.5 py-2 text-sm text-[#4A5468] underline"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        <span className="font-mono text-xs text-[#4A5468] tabular-nums">
          {draft.length}/{MAX_INPUT_CHARS}
        </span>
      </div>
    </form>
  );
}
