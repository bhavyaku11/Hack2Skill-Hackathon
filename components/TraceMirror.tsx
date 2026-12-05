import React from "react";
import type { LearnerClaims } from "@/lib/types";

interface TraceMirrorProps {
  claims: LearnerClaims;
  status: "active" | "ended";
}

export function TraceMirror({ claims, status }: TraceMirrorProps) {
  const hasAny =
    claims.initialLow !== null ||
    claims.initialHigh !== null ||
    claims.mids.length > 0 ||
    claims.midValues.length > 0 ||
    claims.lowUpdates.length > 0 ||
    claims.highUpdates.length > 0 ||
    claims.finalIndex !== null ||
    claims.inspectedCount !== null;

  const rowCount = Math.max(
    claims.mids.length,
    claims.midValues.length,
    claims.lowUpdates.length + claims.highUpdates.length > 0 ? 1 : 0
  );

  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <span className="text-xs font-semibold text-[#4A5468]">
          What I understood from you
        </span>
        {status === "active" && (
          <span className="text-xs text-[#4A5468]">(no ✓/✗ yet)</span>
        )}
      </div>

      {!hasAny ? (
        <p className="text-xs text-[#4A5468]">
          Waiting for your first Binary Search trace step…
        </p>
      ) : (
        <div className="space-y-2 text-xs font-mono text-[#1C2433]">
          <div className="flex flex-wrap gap-3">
            <span>
              low₀:{" "}
              <strong>
                {claims.initialLow !== null ? claims.initialLow : "?"}
              </strong>
            </span>
            <span>
              high₀:{" "}
              <strong>
                {claims.initialHigh !== null ? claims.initialHigh : "?"}
              </strong>
            </span>
            <span>
              final idx:{" "}
              <strong>
                {claims.finalIndex !== null ? claims.finalIndex : "?"}
              </strong>
            </span>
            <span>
              inspected:{" "}
              <strong>
                {claims.inspectedCount !== null ? claims.inspectedCount : "?"}
              </strong>
            </span>
          </div>

          {rowCount > 0 && (
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#1C2433]/25 text-[#4A5468]">
                  <th className="py-1 pr-2 font-medium">step</th>
                  <th className="py-1 pr-2 font-medium">mid</th>
                  <th className="py-1 pr-2 font-medium">val</th>
                  <th className="py-1 font-medium">bound note</th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: Math.max(claims.mids.length, 1) }, (_, idx) => {
                  const mid = claims.mids[idx];
                  const val = claims.midValues[idx];
                  let boundNote = "—";
                  if (idx === 0 && claims.lowUpdates.length > 0) {
                    boundNote = `low→${claims.lowUpdates[0]}`;
                  } else if (idx === 1 && claims.highUpdates.length > 0) {
                    boundNote = `high→${claims.highUpdates[0]}`;
                  }
                  return (
                    <tr key={idx} className="border-b border-[#1C2433]/10">
                      <td className="py-1 pr-2 tabular-nums">{idx + 1}</td>
                      <td className="py-1 pr-2 tabular-nums">
                        {mid !== undefined ? mid : "?"}
                      </td>
                      <td className="py-1 pr-2 tabular-nums">
                        {val !== undefined ? val : "?"}
                      </td>
                      <td className="py-1 tabular-nums">{boundNote}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
