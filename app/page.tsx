"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Composer } from "@/components/Composer";
import { Notebook } from "@/components/Notebook";
import { ProblemCard } from "@/components/ProblemCard";
import { ReasoningPanel } from "@/components/ReasoningPanel";
import { ReplayVisualizer } from "@/components/ReplayVisualizer";
import { SessionRail } from "@/components/SessionRail";
import {
  SummaryOutcomeCard,
  SummaryVisualCard,
} from "@/components/SummaryPanel";
import { TraceDiff } from "@/components/TraceDiff";
import { TraceMirror } from "@/components/TraceMirror";
import type { TutorResponsePayload } from "@/lib/types";

export default function HomePage() {
  const [session, setSession] = useState<TutorResponsePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingAction, setLoadingAction] = useState<"init" | "submit" | "solution">("init");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showReasoning, setShowReasoning] = useState(false);
  const summaryRef = useRef<HTMLDivElement | null>(null);
  const prevEndedRef = useRef(false);

  const startNewRun = useCallback(async () => {
    setLoadingAction("init");
    setLoading(true);
    setErrorMsg(null);
    prevEndedRef.current = false;
    try {
      const res = await fetch("/api/tutor", {
        method: "GET",
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error("Could not initialise a tutoring session.");
      }
      const data = (await res.json()) as TutorResponsePayload;
      setSession(data);
    } catch {
      setErrorMsg(
        "Could not start the tutoring session. Please reload or retry."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void startNewRun();
  }, [startNewRun]);

  useEffect(() => {
    const hasEnded = Boolean(session?.summaryData);
    if (hasEnded && !prevEndedRef.current && summaryRef.current) {
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      summaryRef.current.scrollIntoView({
        behavior: reduced ? "auto" : "smooth",
        block: "nearest",
      });
    }
    prevEndedRef.current = hasEnded;
  }, [session?.summaryData]);

  const sendTurn = async (
    action: "submit" | "show_solution",
    message?: string
  ) => {
    if (!session) return;
    setLoadingAction(action === "show_solution" ? "solution" : "submit");
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stateToken: session.stateToken,
          action,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(
          typeof data?.error === "string"
            ? data.error
            : "Unable to process this turn. Starting a fresh run may help."
        );
        if (data?.resetRequired) {
          await startNewRun();
        }
        return;
      }
      setSession(data as TutorResponsePayload);
    } catch {
      setErrorMsg(
        "Network error while contacting the tutor. Please check your connection and retry."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`mx-auto p-4 sm:p-6 ${
        showReasoning ? "max-w-7xl" : "max-w-6xl"
      }`}
    >
      <SessionRail
        turn={session?.stateSummary.turn ?? 0}
        maxTurns={session?.stateSummary.maxTurns ?? 3}
        hintsGiven={session?.stateSummary.hintsGiven ?? 0}
        maxHints={session?.stateSummary.maxHints ?? 2}
        clarificationUsed={session?.stateSummary.clarificationUsed ?? false}
        fallbackMode={session?.fallbackMode ?? false}
        status={session?.stateSummary.status ?? "active"}
        showReasoning={showReasoning}
        hasReasoning={Boolean(session?.reasoning)}
        onToggleReasoning={() => setShowReasoning((v) => !v)}
      />

      {errorMsg && (
        <div
          role="alert"
          className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-md border-[1.5px] border-[#B4471B] bg-[#FFF4EE] px-4 py-2.5 text-sm text-[#1C2433]"
        >
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => void startNewRun()}
            className="min-h-[36px] cursor-pointer pen-border rounded bg-[#FFFDF7] px-3 py-1 text-xs font-semibold"
          >
            Start New Run
          </button>
        </div>
      )}

      {!session && loading ? (
        <div className="pen-border rounded-md bg-[#FFFDF7] p-8 text-center text-sm text-[#4A5468]">
          Loading Binary Search Concept Card…
        </div>
      ) : session ? (
        <>
          <div
            className={`grid items-start gap-5 ${
              showReasoning
                ? "lg:grid-cols-[356px_1fr_276px]"
                : "lg:grid-cols-[364px_1fr]"
            }`}
          >
            <div className="space-y-4 min-w-0">
              <ProblemCard
                hasSubmitted={
                  session.stateSummary.status === "active"
                    ? session.stateSummary.turn > 0
                    : session.mirrorClaims.mids.length > 0 ||
                      session.mirrorClaims.finalIndex !== null ||
                      session.mirrorClaims.inspectedCount !== null
                }
                mirrorSlot={
                  <TraceMirror
                    claims={session.mirrorClaims}
                    status={session.stateSummary.status}
                  />
                }
              />

              {session.summaryData && (
                <SummaryOutcomeCard
                  summary={session.summaryData}
                  loading={loading}
                  onNewRun={() => void startNewRun()}
                />
              )}
            </div>

            <div className="space-y-4 min-w-0">
              <Notebook
                transcript={session.transcript}
                loading={loading}
                loadingText={
                  loadingAction === "solution"
                    ? "Revealing worked solution…"
                    : "Midpoint is reading your trace…"
                }
                composerSlot={
                  <Composer
                    status={session.stateSummary.status}
                    turn={session.stateSummary.turn}
                    maxTurns={session.stateSummary.maxTurns}
                    loading={loading}
                    onSubmit={(msg) => void sendTurn("submit", msg)}
                    onShowSolution={() => void sendTurn("show_solution")}
                  />
                }
              />

              {session.summaryData && (
                <div ref={summaryRef}>
                  <SummaryVisualCard
                    replaySlot={
                      <ReplayVisualizer
                        steps={session.summaryData.referenceSteps}
                        recommendedNextStep={session.summaryData.nextStepId}
                      />
                    }
                    traceDiffSlot={
                      <TraceDiff
                        referenceSteps={session.summaryData.referenceSteps}
                        foundIndex={session.summaryData.foundIndex}
                        inspected={session.summaryData.inspected}
                        claims={session.mirrorClaims}
                      />
                    }
                  />
                </div>
              )}
            </div>

            {showReasoning && <ReasoningPanel reasoning={session.reasoning} />}
          </div>
        </>
      ) : null}
    </div>
  );
}
