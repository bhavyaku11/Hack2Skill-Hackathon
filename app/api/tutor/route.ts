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

  const vercelIp = request.headers
    .get("x-vercel-forwarded-for")
    ?.split(",")[0]
    ?.trim();
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  const realIp = request.headers.get("x-real-ip")?.trim();
  const xffRightmost = request.headers
    .get("x-forwarded-for")
    ?.split(",")
    .at(-1)
    ?.trim();
  const clientIp = vercelIp || cfIp || realIp || xffRightmost || "local";

  const result = await handleTutorPost(rawBody, { clientIp });
  return NextResponse.json(result.body, { status: result.status });
}
