import React from "react";

interface ArrayStripProps {
  array: readonly number[];
  target?: number;
  highlightTarget?: boolean;
  low?: number;
  high?: number;
  mid?: number;
  found?: boolean;
  compact?: boolean;
}

export function ArrayStrip({
  array,
  target,
  highlightTarget = false,
  low,
  high,
  mid,
  found = false,
  compact = false,
}: ArrayStripProps) {
  const hasPointers = low !== undefined && high !== undefined && mid !== undefined;
  const cellDim = compact
    ? "w-8 h-9 text-xs"
    : "w-8 h-9 sm:w-10 sm:h-10 md:w-11 md:h-11 text-xs sm:text-sm";
  const idxWidth = compact ? "w-8 text-xs" : "w-8 sm:w-10 md:w-11 text-xs";
  const rowGap = compact ? "gap-[3px]" : "gap-[3px] sm:gap-1";

  return (
    <div className="overflow-x-auto pb-1">
      <div className="inline-block min-w-max">
        {/* Zero-based index row */}
        <div
          className={`mb-1 flex ${rowGap} font-mono text-[#4A5468]`}
          aria-hidden="true"
        >
          {array.map((_, idx) => (
            <div key={idx} className={`${idxWidth} text-center tabular-nums`}>
              {idx}
            </div>
          ))}
        </div>

        {/* Array cells */}
        <div
          className={`flex ${rowGap} font-mono`}
          role="list"
          aria-label={`Sorted array of ${array.length} elements`}
        >
          {array.map((val, idx) => {
            const isEliminated = hasPointers && (idx < low || idx > high);
            const isMid = hasPointers && idx === mid;
            const isTargetHint =
              highlightTarget && !hasPointers && target !== undefined && val === target;

            let stateClass = "bg-[#FFFDF7] text-[#1C2433]";
            if (isMid && found) {
              stateClass = "bg-[#2F6B3A] text-white";
            } else if (isMid) {
              stateClass = "bg-[#F2B705] text-[#1C2433]";
            } else if (isEliminated) {
              stateClass = "cell-gone bg-[#FFFDF7] text-[#1C2433]";
            } else if (isTargetHint) {
              stateClass = "bg-[#FFFDF7] text-[#1C2433]";
            }

            return (
              <div
                key={idx}
                role="listitem"
                aria-label={`index ${idx}, value ${val}${isMid ? ", mid" : ""}${
                  isEliminated ? ", eliminated" : ""
                }`}
                className={`${cellDim} pen-border flex items-center justify-center rounded-[4px] font-semibold tabular-nums transition-colors ${stateClass}`}
              >
                {val}
              </div>
            );
          })}
        </div>

        {/* Optional L / M / H pointer row */}
        {hasPointers && (
          <div className={`mt-1.5 flex ${rowGap} font-mono text-xs font-bold`}>
            {array.map((_, idx) => {
              const tags: React.ReactNode[] = [];
              if (idx === low) {
                tags.push(
                  <span key="l" className="text-[#0F766E]">
                    L
                  </span>
                );
              }
              if (idx === mid) {
                tags.push(
                  <span key="m" className="text-[#1C2433]">
                    M
                  </span>
                );
              }
              if (idx === high) {
                tags.push(
                  <span key="h" className="text-[#B4471B]">
                    H
                  </span>
                );
              }
              return (
                <div
                  key={idx}
                  className={`${idxWidth} flex justify-center gap-0.5`}
                >
                  {tags}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
