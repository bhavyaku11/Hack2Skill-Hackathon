import { NextResponse } from "next/server";
import { buildInitialPayload, handleTutorPost } from "@/lib/orchestrator";

export async function GET() {
  return NextResponse.json(buildInitialPayload(), { status: 200 });
}

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  const forwarded = request.headers.get("x-forwarded-for");
  const clientIp = forwarded?.split(",")[0]?.trim() || "local";

  const result = await handleTutorPost(rawBody, { clientIp });
  return NextResponse.json(result.body, { status: result.status });
}
