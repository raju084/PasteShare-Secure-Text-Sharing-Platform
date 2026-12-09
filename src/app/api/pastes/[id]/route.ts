import { NextRequest, NextResponse } from "next/server";
import { consumePaste } from "@/lib/db";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  if (!id || typeof id !== "string") {
    return NextResponse.json({ error: "Paste not found" }, { status: 404 });
  }

  try {
    const paste = await consumePaste(id);
    if (!paste) {
      return NextResponse.json(
        { error: "Paste not found or expired" },
        { status: 404 }
      );
    }

    return NextResponse.json(paste, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch paste:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
