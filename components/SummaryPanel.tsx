import React from "react";
import type { SummaryData, UnderstandingLabel } from "@/lib/types";
import { MathText } from "./MathFormula";

interface SummaryPanelProps {
  summary: SummaryData;
  loading: boolean;
  onNewRun: () => void;
  replaySlot?: React.ReactNode;
  traceDiffSlot?: React.ReactNode;
}

function getLabelStyle(label: UnderstandingLabel) {
  switch (label) {
    case "Demonstrated Understanding":
      return { symbol: "●", bg: "bg-[#E3F0E6]" };
    case "Developing":
      return { symbol: "◐", bg: "bg-[#FFF8DD]" };
    case "Getting Started":
      return { symbol: "○", bg: "bg-[#F1F1EE]" };
  }
}

export function SummaryOutcomeCard({
  summary,
  loading,
  onNewRun,
}: {
  summary: SummaryData;
  loading: boolean;
  onNewRun: () => void;
}) {
  const badge = getLabelStyle(summary.label);

  return (
    <section
      aria-label="Understanding Summary"
      className="pen-border rounded-md bg-[#FFFDF7] p-5"
    >
      <div className="mb-2 text-xs font-semibold text-[#4A5468]">
        Run complete · Understanding summary
      </div>

      <div
        className={`inline-flex items-center gap-2 pen-border rounded-full px-3.5 py-1.5 font-serif text-lg font-bold text-[#1C2433] ${badge.bg}`}
      >
        <span aria-hidden="true">{badge.symbol}</span>
        <span>{summary.label}</span>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-[#1C2433]">
        <strong className="font-semibold">Why this label:</strong>{" "}
        {summary.reason}
      </p>

      <div className="mt-4 rounded-r-md border-y-[1.5px] border-r-[1.5px] border-[#1C2433]/25 border-l-[5px] border-l-[#F2B705] bg-[#FFF8DD] p-3">
        <div className="text-xs font-bold text-[#1C2433]">
          Your next step · <MathText text={summary.nextStepTitle} />
        </div>
        <p className="mt-1 text-xs sm:text-sm text-[#1C2433] leading-relaxed">
          <MathText text={summary.nextStepPrompt} />
        </p>
      </div>

      <div className="mt-3.5 text-xs text-[#4A5468]">
        Scale:{" "}
        <span className="font-medium text-[#1C2433]">● Demonstrated</span> ·{" "}
        <span className="font-medium text-[#1C2433]">◐ Developing</span> ·{" "}
        <span className="font-medium text-[#1C2433]">○ Getting Started</span>
      </div>

      <button
        type="button"
        onClick={onNewRun}
        disabled={loading}
        className="mt-4 w-full min-h-[44px] cursor-pointer rounded bg-[#1C2433] px-5 py-2.5 text-sm font-semibold text-[#F7F4EC] hover:bg-[#2C374D] disabled:opacity-60"
      >
        ↻ Start New Run
      </button>
    </section>
  );
}

export function SummaryVisualCard({
  replaySlot,
  traceDiffSlot,
}: {
  replaySlot?: React.ReactNode;
  traceDiffSlot?: React.ReactNode;
}) {
  return (
    <section
      aria-label="Search Replay and Trace Comparison"
      className="pen-border rounded-md bg-[#FFFDF7] p-5 space-y-4"
    >
      {replaySlot}
      {traceDiffSlot}
    </section>
  );
}

export function SummaryPanel({
  summary,
  loading,
  onNewRun,
  replaySlot,
  traceDiffSlot,
}: SummaryPanelProps) {
  return (
    <div className="grid gap-4">
      <SummaryOutcomeCard
        summary={summary}
        loading={loading}
        onNewRun={onNewRun}
      />
      <SummaryVisualCard
        replaySlot={replaySlot}
        traceDiffSlot={traceDiffSlot}
      />
    </div>
  );
}
