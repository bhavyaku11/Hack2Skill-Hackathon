"use client";

import React, { useEffect, useState } from "react";
import { CONCEPT_ARRAY, CONCEPT_TARGET } from "@/lib/concept";
import type { TraceStep } from "@/lib/types";
import { ArrayStrip } from "./ArrayStrip";
import { MidFormulaEquation } from "./MathFormula";

interface ReplayVisualizerProps {
  steps: TraceStep[];
}

export function ReplayVisualizer({ steps }: ReplayVisualizerProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!playing || reducedMotion) return;
    const id = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= steps.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1400);
    return () => window.clearInterval(id);
  }, [playing, reducedMotion, steps.length]);

  const active = steps[stepIdx] ?? steps[0];
  if (!active) return null;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-serif text-lg font-bold text-[#1C2433]">
          Replay the search
        </h3>
        <div className="flex items-center gap-1.5 text-xs">
          <button
            type="button"
            aria-label="Previous step"
            disabled={stepIdx === 0}
            onClick={() => {
              setPlaying(false);
              setStepIdx((i) => Math.max(0, i - 1));
            }}
            className="min-h-[36px] min-w-[36px] cursor-pointer pen-border rounded bg-[#FFFDF7] px-2.5 font-mono font-semibold disabled:opacity-40"
          >
            ◀
          </button>
          <span className="px-2 font-mono font-semibold tabular-nums text-[#1C2433]">
            step {stepIdx + 1}/{steps.length}
          </span>
          <button
            type="button"
            aria-label="Next step"
            disabled={stepIdx >= steps.length - 1}
            onClick={() => {
              setPlaying(false);
              setStepIdx((i) => Math.min(steps.length - 1, i + 1));
            }}
            className="min-h-[36px] min-w-[36px] cursor-pointer pen-border rounded bg-[#FFFDF7] px-2.5 font-mono font-semibold disabled:opacity-40"
          >
            ▶
          </button>
          {!reducedMotion && (
            <button
              type="button"
              onClick={() => {
                if (playing) {
                  setPlaying(false);
                } else {
                  setStepIdx(0);
                  setPlaying(true);
                }
              }}
              className="min-h-[36px] cursor-pointer pen-border rounded bg-[#FFFDF7] px-3 font-medium text-[#1C2433] hover:bg-[#F1EDE0]"
            >
              {playing ? "❚❚ Pause" : "▶ Play"}
            </button>
          )}
        </div>
      </div>

      <ArrayStrip
        array={CONCEPT_ARRAY}
        target={CONCEPT_TARGET}
        low={active.low}
        mid={active.mid}
        high={active.high}
        found={active.found}
      />

      <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 rounded border border-[#1C2433]/15 bg-[#FAF8F2] px-3 py-2 text-sm text-[#1C2433]">
        <span className="font-serif tabular-nums">
          <span className="italic font-semibold text-[#0F766E]">
            low = {active.low}
          </span>
          {", "}
          <span className="italic font-semibold text-[#B4471B]">
            high = {active.high}
          </span>
        </span>
        <span aria-hidden="true">→</span>
        <MidFormulaEquation
          low={<span className="tabular-nums text-[#0F766E]">{active.low}</span>}
          high={
            <span className="tabular-nums text-[#B4471B]">{active.high}</span>
          }
          result={active.mid}
          lowText={String(active.low)}
          highText={String(active.high)}
        />
        <span className="font-serif">
          · <span className="italic">array</span>[{active.mid}] ={" "}
          <strong className="tabular-nums">{active.value}</strong>
        </span>
        <span className="text-xs sm:text-sm text-[#4A5468]">
          ({active.decision})
        </span>
      </div>
      <div className="mt-1.5 flex flex-wrap gap-3 text-xs text-[#4A5468]">
        <span>
          <strong className="font-mono text-[#0F766E]">L</strong> = low
        </span>
        <span>
          <strong className="font-mono text-[#1C2433]">M</strong> = mid
        </span>
        <span>
          <strong className="font-mono text-[#B4471B]">H</strong> = high
        </span>
        <span>Hatched = eliminated half</span>
      </div>
    </div>
  );
}
