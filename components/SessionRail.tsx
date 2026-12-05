import React from "react";

interface SessionRailProps {
  turn: number;
  maxTurns: number;
  hintsGiven: number;
  maxHints: number;
  clarificationUsed: boolean;
  fallbackMode: boolean;
  status: "active" | "ended";
  showReasoning: boolean;
  hasReasoning: boolean;
  onToggleReasoning: () => void;
}

function DotTrack({
  used,
  total,
  label,
}: {
  used: number;
  total: number;
  label: string;
}) {
  return (
    <div
      className="flex items-center gap-1.5 text-sm"
      aria-label={`${label}: ${used} of ${total}`}
    >
      <span className="text-[#4A5468] font-medium">{label}</span>
      <span className="flex items-center gap-1" aria-hidden="true">
        {Array.from({ length: total }, (_, idx) => {
          const active = idx < used;
          return (
            <span
              key={idx}
              className={`inline-block h-3 w-3 rounded-full border-[1.5px] border-[#1C2433] ${
                active ? "bg-[#1C2433]" : "bg-transparent"
              }`}
            />
          );
        })}
      </span>
      <span className="font-mono text-xs font-semibold tabular-nums">
        {used}/{total}
      </span>
    </div>
  );
}

export function SessionRail({
  turn,
  maxTurns,
  hintsGiven,
  maxHints,
  clarificationUsed,
  fallbackMode,
  status,
  showReasoning,
  hasReasoning,
  onToggleReasoning,
}: SessionRailProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b-[1.5px] border-[#1C2433] pb-3.5 mb-5">
      <div className="flex flex-wrap items-center gap-2.5">
        <span
          className="font-mono pen-border rounded bg-[#FFFDF7] px-2 py-0.5 text-sm font-bold"
          aria-hidden="true"
        >
          [ ↓ ]
        </span>
        <h1 className="font-serif text-2xl font-bold tracking-tight text-[#1C2433]">
          Midpoint
        </h1>
        <span className="hidden text-sm text-[#4A5468] sm:inline">
          · Binary Search, taught not told
        </span>
        {fallbackMode && (
          <span
            role="status"
            className="pen-border rounded-full bg-[#FFF8DD] px-2.5 py-0.5 text-xs font-semibold text-[#1C2433]"
          >
            Offline tutor active (AI fallback)
          </span>
        )}
        {status === "ended" && (
          <span className="pen-border rounded-full bg-[#E3F0E6] px-2.5 py-0.5 text-xs font-semibold text-[#1C2433]">
            Run complete
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <DotTrack used={turn} total={maxTurns} label="Turns" />
        <DotTrack used={hintsGiven} total={maxHints} label="Hints" />
        {clarificationUsed && (
          <span className="pen-border rounded-full bg-[#F1F1EE] px-2.5 py-0.5 text-xs font-medium text-[#1C2433]">
            Clarify 1/1
          </span>
        )}
        <button
          type="button"
          aria-expanded={showReasoning}
          onClick={onToggleReasoning}
          className={`min-h-[36px] cursor-pointer pen-border rounded px-3 py-1 text-xs font-semibold transition-colors ${
            showReasoning
              ? "bg-[#1C2433] text-[#F7F4EC]"
              : "bg-[#FFFDF7] text-[#1C2433] hover:bg-[#F1EDE0]"
          }`}
        >
          {showReasoning ? "Hide AI reasoning" : "AI reasoning"}
          {!showReasoning && hasReasoning ? " ●" : ""}
        </button>
      </div>
    </header>
  );
}
