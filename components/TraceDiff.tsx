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

  return (
    <div className="border-t-[1.5px] border-dashed border-[#1C2433]/30 pt-4">
      <h3 className="mb-2 text-xs font-semibold text-[#4A5468]">
        Your trace vs. reference
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left font-mono text-xs text-[#1C2433]">
          <thead>
            <tr className="border-b-[1.5px] border-[#1C2433]/40 text-[#4A5468]">
              <th className="py-1.5 pr-2">Iter</th>
              <th className="py-1.5 pr-2">Low</th>
              <th className="py-1.5 pr-2">High</th>
              <th className="py-1.5 pr-2">Mid</th>
              <th className="py-1.5 pr-2">Arr[Mid]</th>
              <th className="py-1.5 pr-2">Decision</th>
              <th className="py-1.5">You</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-[#1C2433]/15">
              <td className="py-1.5 pr-2">Init</td>
              <td className="py-1.5 pr-2 tabular-nums">0</td>
              <td className="py-1.5 pr-2 tabular-nums">8</td>
              <td className="py-1.5 pr-2">—</td>
              <td className="py-1.5 pr-2">—</td>
              <td className="py-1.5 pr-2 font-sans text-xs">
                Initial bounds
              </td>
              <td
                className={`py-1.5 font-bold ${
                  boundsOk
                    ? "text-[#2F6B3A]"
                    : !hasAnyAttempt
                      ? "font-normal text-[#4A5468]"
                      : "text-[#B4471B]"
                }`}
              >
                {boundsOk
                  ? "✓"
                  : !hasAnyAttempt
                    ? "not tried"
                    : claims.initialLow === null && claims.initialHigh === null
                      ? "✗ missing"
                      : `✗ (${claims.initialLow ?? "?"}, ${claims.initialHigh ?? "?"})`}
              </td>
            </tr>
            {referenceSteps.map((step, idx) => {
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

              return (
                <tr key={step.iter} className="border-b border-[#1C2433]/15">
                  <td className="py-1.5 pr-2 tabular-nums">{step.iter}</td>
                  <td className="py-1.5 pr-2 tabular-nums">{step.low}</td>
                  <td className="py-1.5 pr-2 tabular-nums">{step.high}</td>
                  <td className="py-1.5 pr-2 tabular-nums font-bold">
                    {step.mid}
                  </td>
                  <td className="py-1.5 pr-2 tabular-nums">{step.value}</td>
                  <td className="py-1.5 pr-2 font-sans text-xs">
                    {step.decision}
                  </td>
                  <td
                    className={`py-1.5 font-bold ${
                      stepOk
                        ? "text-[#2F6B3A]"
                        : !hasAnyAttempt
                          ? "font-normal text-[#4A5468]"
                          : "text-[#B4471B]"
                    }`}
                  >
                    {statusText}
                  </td>
                </tr>
              );
            })}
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
