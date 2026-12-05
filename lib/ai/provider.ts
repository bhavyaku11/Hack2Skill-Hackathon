import { GoogleGenAI, type Schema } from "@google/genai";
import type { z } from "zod";

export class ProviderUnavailableError extends Error {
  constructor(message: string, public readonly causeError?: unknown) {
    super(message);
    this.name = "ProviderUnavailableError";
  }
}

export interface StructuredAiRequest<T> {
  systemInstruction: string;
  prompt: string;
  responseSchema: Schema;
  zodSchema: z.ZodType<T>;
  temperature: number;
  timeoutMs?: number;
}

export interface AiClient {
  generateStructuredJson<T>(req: StructuredAiRequest<T>): Promise<T>;
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return fenced ? fenced[1].trim() : trimmed;
}

async function callWithTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  controller: AbortController
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new Error(`Gemini request timed out after ${timeoutMs}ms`));
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export class GeminiAiClient implements AiClient {
  private readonly apiKey: string;
  private readonly primaryModel: string;
  private readonly fallbackModel: string;

  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY?.trim() ?? "";
    this.primaryModel =
      process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
    this.fallbackModel =
      process.env.GEMINI_FALLBACK_MODEL?.trim() || "gemini-3.5-flash";
  }

  async generateStructuredJson<T>(req: StructuredAiRequest<T>): Promise<T> {
    if (!this.apiKey) {
      throw new ProviderUnavailableError("GEMINI_API_KEY is not configured");
    }

    const ai = new GoogleGenAI({ apiKey: this.apiKey });
    const modelsToTry =
      this.fallbackModel && this.fallbackModel !== this.primaryModel
        ? [this.primaryModel, this.fallbackModel]
        : [this.primaryModel, this.primaryModel];

    let lastError: unknown;
    const timeoutMs = req.timeoutMs ?? 10000;

    for (const model of modelsToTry) {
      const controller = new AbortController();
      const thinkingConfig = model.includes("lite")
        ? undefined
        : { thinkingBudget: 0 };
      try {
        const response = await callWithTimeout(
          ai.models.generateContent({
            model,
            contents: req.prompt,
            config: {
              abortSignal: controller.signal,
              systemInstruction: req.systemInstruction,
              temperature: req.temperature,
              ...(thinkingConfig ? { thinkingConfig } : {}),
              responseMimeType: "application/json",
              responseSchema: req.responseSchema,
            },
          }),
          timeoutMs,
          controller
        );

        const rawText = response.text;
        if (!rawText) {
          throw new Error("Empty response text from Gemini");
        }
        const parsedJson = JSON.parse(stripJsonFences(rawText));
        const validated = req.zodSchema.safeParse(parsedJson);
        if (!validated.success) {
          throw new Error(
            `Zod validation failed: ${validated.error.issues.map((i) => i.message).join(", ")}`
          );
        }
        return validated.data;
      } catch (err) {
        lastError = err;
        const msg = err instanceof Error ? err.message : String(err);
        console.warn(`[Midpoint AI] attempt failed on ${model}: ${msg.slice(0, 180)}`);
      }
    }

    throw new ProviderUnavailableError(
      "AI provider failed after retry",
      lastError
    );
  }
}

export function createDefaultAiClient(): AiClient {
  return new GeminiAiClient();
}
