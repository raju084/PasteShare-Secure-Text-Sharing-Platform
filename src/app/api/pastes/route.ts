import { NextRequest, NextResponse } from "next/server";
import { createPaste } from "@/lib/db";

function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1;
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body" },
      { status: 400 }
    );
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json(
      { error: "Request body must be a JSON object" },
      { status: 400 }
    );
  }

  const { content, ttl_seconds, max_views } = body as Record<string, unknown>;

  if (typeof content !== "string" || content.trim().length === 0) {
    return NextResponse.json(
      { error: "content is required and must be a non-empty string" },
      { status: 400 }
    );
  }

  if (ttl_seconds !== undefined && ttl_seconds !== null && !isPositiveInteger(ttl_seconds)) {
    return NextResponse.json(
      { error: "ttl_seconds must be a positive integer (>= 1)" },
      { status: 400 }
    );
  }

  if (max_views !== undefined && max_views !== null && !isPositiveInteger(max_views)) {
    return NextResponse.json(
      { error: "max_views must be a positive integer (>= 1)" },
      { status: 400 }
    );
  }

  try {
    const paste = await createPaste({
      content,
      ttlSeconds: ttl_seconds ?? null,
      maxViews: max_views ?? null,
    });

    const origin = request.nextUrl.origin;
    return NextResponse.json(
      {
        id: paste.id,
        url: `${origin}/p/${paste.id}`,
        expires_at: paste.expires_at ? paste.expires_at.toISOString() : null,
        max_views: paste.max_views,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Failed to create paste:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
