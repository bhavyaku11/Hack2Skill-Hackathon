import React from "react";
import type { LearnerClaims, TraceStep } from "@/lib/types";

interface TraceDiffProps {
  referenceSteps: TraceStep[];
  foundIndex: number;
  inspected: number;
  claims: LearnerClaims;
}

export function TraceDiff({
  referenceSteps,
  foundIndex,
  inspected,
  claims,
}: TraceDiffProps) {
  const hasAnyAttempt =
    claims.initialLow !== null ||
    claims.initialHigh !== null ||
    claims.mids.length > 0 ||
    claims.midValues.length > 0 ||
    claims.lowUpdates.length > 0 ||
    claims.highUpdates.length > 0 ||
    claims.finalIndex !== null ||
    claims.inspectedCount !== null;

  const boundsOk = claims.initialLow === 0 && claims.initialHigh === 8;

  const initStatusText = boundsOk
    ? "✓"
    : !hasAnyAttempt
      ? "not tried"
      : claims.initialLow === null && claims.initialHigh === null
        ? "✗ missing"
        : `✗ (${claims.initialLow ?? "?"}, ${claims.initialHigh ?? "?"})`;

  const initStatusTone: "ok" | "neutral" | "err" = boundsOk
    ? "ok"
    : !hasAnyAttempt
      ? "neutral"
      : "err";

  const rows: Array<{
    key: string;
    iterLabel: string;
    cardTitle: string;
    low: number;
    high: number;
    mid: number | null;
    value: number | null;
    decision: string;
    statusText: string;
    statusTone: "ok" | "neutral" | "err";
  }> = [
    {
      key: "init",
      iterLabel: "Init",
      cardTitle: "Init",
      low: 0,
      high: 8,
      mid: null,
      value: null,
      decision: "Initial bounds",
      statusText: initStatusText,
      statusTone: initStatusTone,
    },
    ...referenceSteps.map((step, idx) => {
      const midMatched = claims.mids[idx] === step.mid;
      const valMatched = claims.midValues[idx] === step.value;
      const updateMatched =
        idx === 0
          ? claims.lowUpdates.includes(step.nextLow)
          : idx === 1
            ? claims.highUpdates.includes(step.nextHigh)
            : true;
      const stepOk = midMatched && valMatched && updateMatched;

      let statusText = "✓";
      if (!hasAnyAttempt) {
        statusText = "not tried";
      } else if (!midMatched) {
        statusText =
          claims.mids[idx] !== undefined
            ? `✗ mid ${claims.mids[idx]}`
            : "✗ missing mid";
      } else if (!valMatched) {
        statusText =
          claims.midValues[idx] !== undefined
            ? `✗ val ${claims.midValues[idx]}`
            : "✗ missing val";
      } else if (!updateMatched) {
        statusText = "✗ bound";
      }

      const statusTone: "ok" | "neutral" | "err" = stepOk
        ? "ok"
        : !hasAnyAttempt
          ? "neutral"
          : "err";

      return {
        key: `iter-${step.iter}`,
        iterLabel: String(step.iter),
        cardTitle: `Iteration ${step.iter}`,
        low: step.low,
        high: step.high,
        mid: step.mid,
        value: step.value,
        decision: step.decision,
        statusText,
        statusTone,
      };
    }),
  ];

  const toneTextClass = (tone: "ok" | "neutral" | "err") =>
    tone === "ok"
      ? "text-[#2F6B3A] font-bold"
      : tone === "neutral"
        ? "text-[#4A5468] font-normal"
        : "text-[#B4471B] font-bold";

  const toneBadgeClass = (tone: "ok" | "neutral" | "err") =>
    tone === "ok"
      ? "border-[#2F6B3A]/40 bg-[#E3F0E6] text-[#2F6B3A] font-bold"
      : tone === "neutral"
        ? "border-[#1C2433]/20 bg-[#F1F1EE] text-[#4A5468] font-medium"
        : "border-[#B4471B]/40 bg-[#FFF4EE] text-[#B4471B] font-bold";

  return (
    <div className="border-t-[1.5px] border-dashed border-[#1C2433]/30 pt-4">
      <h3 className="mb-2 text-xs font-semibold text-[#4A5468]">
        Your trace vs. reference
      </h3>

      {/* Compact mobile cards (<640px) */}
      <div className="space-y-2 sm:hidden">
        {rows.map((row) => (
          <div
            key={row.key}
            className="rounded border border-[#1C2433]/25 bg-[#FAF8F2] p-2.5 space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold text-[#1C2433]">
                {row.cardTitle}
              </span>
              <span
                className={`rounded border px-2 py-0.5 font-mono text-xs whitespace-nowrap ${toneBadgeClass(
                  row.statusTone
                )}`}
              >
                {row.statusText}
              </span>
            </div>

            <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs text-[#1C2433] tabular-nums">
              <span>
                <span className="text-[#4A5468]">low:</span> {row.low}
              </span>
              <span>
                <span className="text-[#4A5468]">high:</span> {row.high}
              </span>
              {row.mid !== null && (
                <span>
                  <span className="text-[#4A5468]">mid:</span>{" "}
                  <strong>{row.mid}</strong>
                </span>
              )}
              {row.value !== null && (
                <span>
                  <span className="text-[#4A5468]">arr[mid]:</span> {row.value}
                </span>
              )}
            </div>

            <div className="font-sans text-xs text-[#1C2433] leading-snug">
              {row.decision}
            </div>
          </div>
        ))}
      </div>

      {/* Scrollable table on >=640px */}
      <div className="hidden sm:block overflow-x-auto">
        <table className="w-full min-w-[540px] border-collapse text-left font-mono text-xs text-[#1C2433]">
          <thead>
            <tr className="border-b-[1.5px] border-[#1C2433]/40 text-[#4A5468]">
              <th className="py-1.5 pr-3 whitespace-nowrap">Iter</th>
              <th className="py-1.5 pr-3 whitespace-nowrap">Low</th>
              <th className="py-1.5 pr-3 whitespace-nowrap">High</th>
              <th className="py-1.5 pr-3 whitespace-nowrap">Mid</th>
              <th className="py-1.5 pr-3 whitespace-nowrap">Arr[Mid]</th>
              <th className="py-1.5 pr-3">Decision</th>
              <th className="py-1.5 whitespace-nowrap">You</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key} className="border-b border-[#1C2433]/15">
                <td className="py-1.5 pr-3 tabular-nums whitespace-nowrap">
                  {row.iterLabel}
                </td>
                <td className="py-1.5 pr-3 tabular-nums whitespace-nowrap">
                  {row.low}
                </td>
                <td className="py-1.5 pr-3 tabular-nums whitespace-nowrap">
                  {row.high}
                </td>
                <td className="py-1.5 pr-3 tabular-nums whitespace-nowrap font-bold">
                  {row.mid ?? "—"}
                </td>
                <td className="py-1.5 pr-3 tabular-nums whitespace-nowrap">
                  {row.value ?? "—"}
                </td>
                <td className="py-1.5 pr-3 font-sans text-xs">
                  {row.decision}
                </td>
                <td
                  className={`py-1.5 whitespace-nowrap ${toneTextClass(
                    row.statusTone
                  )}`}
                >
                  {row.statusText}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-4 font-mono text-xs text-[#1C2433]">
        <span>
          Final index: <strong>{foundIndex}</strong>{" "}
          <span
            className={
              claims.finalIndex === foundIndex
                ? "text-[#2F6B3A] font-bold"
                : !hasAnyAttempt
                  ? "text-[#4A5468]"
                  : "text-[#B4471B] font-bold"
            }
          >
            (
            {claims.finalIndex === foundIndex
              ? "✓"
              : !hasAnyAttempt
                ? "not tried"
                : `yours: ${claims.finalIndex ?? "—"}`}
            )
          </span>
        </span>
        <span>
          Middle elements inspected: <strong>{inspected}</strong>{" "}
          <span
            className={
              claims.inspectedCount === inspected
                ? "text-[#2F6B3A] font-bold"
                : !hasAnyAttempt
                  ? "text-[#4A5468]"
                  : "text-[#B4471B] font-bold"
            }
          >
            (
            {claims.inspectedCount === inspected
              ? "✓"
              : !hasAnyAttempt
                ? "not tried"
                : `yours: ${claims.inspectedCount ?? "—"}`}
            )
          </span>
        </span>
      </div>
    </div>
  );
}
