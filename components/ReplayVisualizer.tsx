"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CONCEPT_ARRAY, CONCEPT_TARGET } from "@/lib/concept";
import { binarySearchTrace } from "@/lib/trace";
import type { NextStepId, TraceStep } from "@/lib/types";
import { ArrayStrip } from "./ArrayStrip";
import { MidFormulaEquation } from "./MathFormula";

interface ReplayVisualizerProps {
  steps: TraceStep[];
  recommendedNextStep?: NextStepId;
}

interface EdgeCasePreset {
  id: string;
  label: string;
  array: readonly number[];
  target: number;
  matchesNextSteps?: NextStepId[];
}

const REPLAY_PRESETS: readonly EdgeCasePreset[] = [
  {
    id: "practice",
    label: "Practice (31)",
    array: CONCEPT_ARRAY,
    target: CONCEPT_TARGET,
    matchesNextSteps: ["why_sorted_required"],
  },
  {
    id: "first",
    label: "First (2)",
    array: [2, 5, 9, 14, 18, 21, 27],
    target: 2,
    matchesNextSteps: ["revisit_mid_formula", "try_coding_extension"],
  },
  {
    id: "last",
    label: "Last (27)",
    array: [2, 5, 9, 14, 18, 21, 27],
    target: 27,
    matchesNextSteps: [
      "revisit_boundary_updates",
      "count_inspections",
      "try_coding_extension",
    ],
  },
  {
    id: "absent",
    label: "Absent (6)",
    array: [1, 4, 7, 10, 13],
    target: 6,
    matchesNextSteps: ["trace_absent_target"],
  },
  {
    id: "single",
    label: "Single [8]",
    array: [8],
    target: 8,
    matchesNextSteps: ["edge_single_element"],
  },
  {
    id: "empty",
    label: "Empty []",
    array: [],
    target: 9,
    matchesNextSteps: ["edge_empty_array"],
  },
];

export function ReplayVisualizer({
  steps,
  recommendedNextStep,
}: ReplayVisualizerProps) {
  const [presetId, setPresetId] = useState<string>("practice");
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const preset =
    REPLAY_PRESETS.find((p) => p.id === presetId) ?? REPLAY_PRESETS[0];

  const trace = useMemo(() => {
    if (preset.id === "practice") {
      const last = steps[steps.length - 1];
      return {
        steps,
        foundIndex: last?.found ? last.mid : -1,
        inspected: steps.length,
        found: Boolean(last?.found),
      };
    }
    return binarySearchTrace(preset.array, preset.target);
  }, [preset, steps]);

  const activeSteps = trace.steps;
  const active = activeSteps[stepIdx] ?? activeSteps[0] ?? null;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!playing || reducedMotion || activeSteps.length <= 1) return;
    const id = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= activeSteps.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1400);
    return () => window.clearInterval(id);
  }, [playing, reducedMotion, activeSteps.length]);

  const selectPreset = (id: string) => {
    setPresetId(id);
    setStepIdx(0);
    setPlaying(false);
  };

  const isEmptyCase = preset.array.length === 0;
  const isFinalAbsentStep =
    Boolean(active) && !trace.found && stepIdx === activeSteps.length - 1;

  const activeBranch: "found" | "right" | "left" | "empty" = !active
    ? "empty"
    : active.found
      ? "found"
      : active.value < preset.target
        ? "right"
        : "left";

  const outcomeBadge = trace.found
    ? `Found at index ${trace.foundIndex} · ${trace.inspected} check${
        trace.inspected === 1 ? "" : "s"
      }`
    : `Not found (−1) · ${trace.inspected} check${
        trace.inspected === 1 ? "" : "s"
      }`;

  const pseudoLines = [
    {
      num: 1,
      code: `low = 0, high = ${preset.array.length - 1}`,
      active: isEmptyCase || stepIdx === 0,
      tone: "neutral" as const,
      note: isEmptyCase ? "n = 0 → high = −1" : undefined,
    },
    {
      num: 2,
      code: "while low <= high:",
      active: isEmptyCase,
      tone: isEmptyCase ? ("err" as const) : ("neutral" as const),
      note: isEmptyCase ? "0 <= −1 is false" : undefined,
    },
    {
      num: 3,
      code: "  mid = floor((low + high) / 2)",
      active: Boolean(active),
      tone: "mid" as const,
      note: active ? `mid = ${active.mid}, arr[${active.mid}] = ${active.value}` : undefined,
    },
    {
      num: 4,
      code: "  if arr[mid] == target: return mid",
      active: activeBranch === "found",
      tone: "found" as const,
      note: activeBranch === "found" && active ? `→ return ${active.mid}` : undefined,
    },
    {
      num: 5,
      code: "  elif arr[mid] < target: low = mid + 1",
      active: activeBranch === "right",
      tone: "low" as const,
      note:
        activeBranch === "right" && active ? `→ low = ${active.nextLow}` : undefined,
    },
    {
      num: 6,
      code: "  else: high = mid - 1",
      active: activeBranch === "left",
      tone: "high" as const,
      note:
        activeBranch === "left" && active ? `→ high = ${active.nextHigh}` : undefined,
    },
    {
      num: 7,
      code: "return -1",
      active: isEmptyCase || isFinalAbsentStep,
      tone: "err" as const,
      note: isEmptyCase
        ? "→ target absent"
        : isFinalAbsentStep && active
          ? `→ next low (${active.nextLow}) > high (${active.nextHigh})`
          : undefined,
    },
  ];

  const lineClass = (
    isActive: boolean,
    tone: "neutral" | "mid" | "found" | "low" | "high" | "err"
  ) => {
    if (!isActive) return "border-l-2 border-transparent text-[#4A5468]";
    switch (tone) {
      case "found":
        return "border-l-[3px] border-[#2F6B3A] bg-[#E3F0E6] text-[#1C2433] font-semibold";
      case "low":
        return "border-l-[3px] border-[#0F766E] bg-[#E6F4F1] text-[#1C2433] font-semibold";
      case "high":
        return "border-l-[3px] border-[#B4471B] bg-[#FFF0E8] text-[#1C2433] font-semibold";
      case "mid":
        return "border-l-[3px] border-[#F2B705] bg-[#FFF8DD] text-[#1C2433] font-semibold";
      case "err":
        return "border-l-[3px] border-[#B4471B] bg-[#FFF4EE] text-[#1C2433] font-semibold";
      default:
        return "border-l-[3px] border-[#1C2433]/40 bg-[#F1EDE0] text-[#1C2433]";
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-serif text-lg font-bold text-[#1C2433]">
            Replay the search
          </h3>
          <span
            className={`rounded border px-2 py-0.5 font-mono text-[11px] font-semibold ${
              trace.found
                ? "border-[#2F6B3A]/40 bg-[#E3F0E6] text-[#2F6B3A]"
                : "border-[#B4471B]/40 bg-[#FFF4EE] text-[#B4471B]"
            }`}
          >
            {outcomeBadge}
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          <button
            type="button"
            aria-label="Previous step"
            disabled={activeSteps.length === 0 || stepIdx === 0}
            onClick={() => {
              setPlaying(false);
              setStepIdx((i) => Math.max(0, i - 1));
            }}
            className="min-h-[36px] min-w-[36px] cursor-pointer pen-border rounded bg-[#FFFDF7] px-2.5 font-mono font-semibold disabled:opacity-40"
          >
            ◀
          </button>
          <span className="px-2 font-mono font-semibold tabular-nums text-[#1C2433]">
            {activeSteps.length === 0
              ? "0 steps"
              : `step ${stepIdx + 1}/${activeSteps.length}`}
          </span>
          <button
            type="button"
            aria-label="Next step"
            disabled={
              activeSteps.length === 0 || stepIdx >= activeSteps.length - 1
            }
            onClick={() => {
              setPlaying(false);
              setStepIdx((i) => Math.min(activeSteps.length - 1, i + 1));
            }}
            className="min-h-[36px] min-w-[36px] cursor-pointer pen-border rounded bg-[#FFFDF7] px-2.5 font-mono font-semibold disabled:opacity-40"
          >
            ▶
          </button>
          {!reducedMotion && activeSteps.length > 1 && (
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

      {/* Post-run Concept Card edge-case switcher (unlocked only after run ends) */}
      <div>
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1 text-xs text-[#4A5468]">
          <span className="font-semibold">Explore Concept Card cases</span>
          <span className="font-mono text-[11px]">
            Target: <strong className="text-[#1C2433]">{preset.target}</strong>
          </span>
        </div>
        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label="Concept Card replay cases"
        >
          {REPLAY_PRESETS.map((item) => {
            const selected = item.id === preset.id;
            const isRecommended =
              item.id !== "practice" &&
              Boolean(
                recommendedNextStep &&
                  item.matchesNextSteps?.includes(recommendedNextStep)
              );

            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={selected}
                onClick={() => selectPreset(item.id)}
                title={
                  isRecommended
                    ? "Matches your recommended Next Step"
                    : undefined
                }
                className={`min-h-[32px] cursor-pointer rounded border px-2.5 py-1 font-mono text-xs transition-colors ${
                  selected
                    ? "border-[#1C2433] bg-[#1C2433] font-semibold text-[#F7F4EC]"
                    : "border-[#1C2433]/35 bg-[#FAF8F2] text-[#1C2433] hover:bg-[#F1EDE0]"
                }`}
              >
                {item.label}
                {isRecommended && (
                  <span
                    className={`ml-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle ${
                      selected ? "bg-[#F2B705]" : "bg-[#B4471B]"
                    }`}
                    aria-label="Recommended next step"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {isEmptyCase ? (
        <div className="rounded border border-dashed border-[#1C2433]/40 bg-[#FAF8F2] p-3.5 text-xs sm:text-sm text-[#1C2433]">
          <div className="font-mono font-semibold">
            array = [] <span className="text-[#4A5468]">(length 0)</span>
          </div>
          <p className="mt-1 text-xs text-[#4A5468]">
            Initial bounds are{" "}
            <span className="font-mono font-semibold text-[#0F766E]">
              low = 0
            </span>{" "}
            and{" "}
            <span className="font-mono font-semibold text-[#B4471B]">
              high = −1
            </span>
            . Because <span className="font-mono text-[#1C2433]">low &gt; high</span>{" "}
            immediately, the loop body never executes and Binary Search returns{" "}
            <span className="font-mono font-semibold text-[#B4471B]">−1</span>.
          </p>
        </div>
      ) : active ? (
        <>
          <ArrayStrip
            array={preset.array}
            target={preset.target}
            low={active.low}
            mid={active.mid}
            high={active.high}
            found={active.found}
          />

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 rounded border border-[#1C2433]/15 bg-[#FAF8F2] px-3 py-2 text-sm text-[#1C2433]">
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
              low={
                <span className="tabular-nums text-[#0F766E]">
                  {active.low}
                </span>
              }
              high={
                <span className="tabular-nums text-[#B4471B]">
                  {active.high}
                </span>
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

          {isFinalAbsentStep && (
            <div className="rounded border border-[#B4471B]/35 bg-[#FFF4EE] px-3 py-1.5 font-mono text-xs text-[#B4471B]">
              Loop terminates: low ({active.nextLow}) &gt; high ({active.nextHigh}) → target {preset.target} is not in the array (return −1).
            </div>
          )}

          <div className="flex flex-wrap gap-3 text-xs text-[#4A5468]">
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
        </>
      ) : null}

      {/* Synchronized pseudocode trace */}
      <div className="rounded border border-[#1C2433]/25 bg-[#FAF8F2] p-2.5">
        <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#4A5468]">
          Synchronized pseudocode
        </div>
        <div className="overflow-x-auto">
          <ol className="min-w-[300px] space-y-0.5 font-mono text-[11.5px] sm:text-xs leading-relaxed">
            {pseudoLines.map((line) => (
              <li
                key={line.num}
                className={`flex flex-wrap items-baseline justify-between gap-x-3 rounded-r px-2 py-0.5 ${lineClass(
                  line.active,
                  line.tone
                )}`}
              >
                <span className="whitespace-pre">
                  <span className="mr-2 inline-block w-3 text-[#4A5468]/70 select-none">
                    {line.num}
                  </span>
                  {line.code}
                </span>
                {line.active && line.note && (
                  <span className="text-[11px] font-medium text-[#4A5468]">
                    {line.note}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
