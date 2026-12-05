import React from "react";

interface FloorFractionProps {
  left: React.ReactNode;
  right: React.ReactNode;
  denominator?: React.ReactNode;
  ariaLabel?: string;
}

function FloorBracket({ side }: { side: "left" | "right" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 8 34"
      className="h-[2.15em] w-[0.5em] shrink-0 text-[#1C2433]"
      fill="none"
    >
      {side === "left" ? (
        <path
          d="M2.5 2V31H7"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="square"
        />
      ) : (
        <path
          d="M5.5 2V31H1"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="square"
        />
      )}
    </svg>
  );
}

/**
 * Renders an authentic mathematical floor fraction: ⌊ (left + right) / denominator ⌋
 */
export function FloorFraction({
  left,
  right,
  denominator = "2",
  ariaLabel,
}: FloorFractionProps) {
  return (
    <span
      role="math"
      aria-label={ariaLabel}
      className="inline-flex items-center align-middle gap-0.5 font-serif text-[#1C2433]"
    >
      <FloorBracket side="left" />
      <span className="inline-flex flex-col items-center px-1 leading-none">
        <span className="border-b-[1.5px] border-[#1C2433] px-1 pb-0.5 text-[0.92em] whitespace-nowrap">
          {left} + {right}
        </span>
        <span className="pt-0.5 text-[0.92em] tabular-nums">
          {denominator}
        </span>
      </span>
      <FloorBracket side="right" />
    </span>
  );
}

export function MidFormulaEquation({
  low = <span className="italic text-[#0F766E]">low</span>,
  high = <span className="italic text-[#B4471B]">high</span>,
  result,
  lowText = "low",
  highText = "high",
}: {
  low?: React.ReactNode;
  high?: React.ReactNode;
  result?: React.ReactNode;
  lowText?: string;
  highText?: string;
}) {
  const spoken = `mid equals floor of (${lowText} plus ${highText}) divided by 2${
    result !== undefined ? ` equals ${String(result)}` : ""
  }`;
  return (
    <span
      role="math"
      aria-label={spoken}
      className="inline-flex flex-wrap items-center gap-1.5 font-serif text-[#1C2433]"
    >
      <span className="italic font-semibold">mid</span>
      <span>=</span>
      <FloorFraction left={low} right={high} />
      {result !== undefined && (
        <>
          <span>=</span>
          <span className="font-semibold tabular-nums">{result}</span>
        </>
      )}
    </span>
  );
}

const FLOOR_PATTERN =
  /floor\s*\(\s*\(\s*([^+()]+?)\s*\+\s*([^+()]+?)\s*\)\s*\/\s*2\s*\)/gi;

function beautifyMathSymbols(segment: string): string {
  return segment
    .replace(/<=/g, "≤")
    .replace(/>=/g, "≥")
    .replace(/!=/g, "≠")
    .replace(/\s->\s/g, " → ");
}

/**
 * Formats tutor prose so ASCII floor((a + b) / 2) and comparison operators render
 * as clean inline mathematical notation.
 */
export function MathText({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  let lastIdx = 0;
  let matchIdx = 0;

  for (const match of text.matchAll(FLOOR_PATTERN)) {
    const start = match.index ?? 0;
    if (start > lastIdx) {
      parts.push(
        <React.Fragment key={`t-${matchIdx++}`}>
          {beautifyMathSymbols(text.slice(lastIdx, start))}
        </React.Fragment>
      );
    }
    const leftRaw = match[1].trim();
    const rightRaw = match[2].trim();
    parts.push(
      <span key={`f-${matchIdx++}`} className="mx-0.5 inline-block align-middle">
        <FloorFraction
          left={
            <span className={/^[a-z]+$/i.test(leftRaw) ? "italic" : "tabular-nums"}>
              {leftRaw}
            </span>
          }
          right={
            <span className={/^[a-z]+$/i.test(rightRaw) ? "italic" : "tabular-nums"}>
              {rightRaw}
            </span>
          }
          ariaLabel={`floor of (${leftRaw} plus ${rightRaw}) divided by 2`}
        />
      </span>
    );
    lastIdx = start + match[0].length;
  }

  if (lastIdx < text.length) {
    parts.push(
      <React.Fragment key={`t-${matchIdx++}`}>
        {beautifyMathSymbols(text.slice(lastIdx))}
      </React.Fragment>
    );
  }

  return <>{parts}</>;
}
