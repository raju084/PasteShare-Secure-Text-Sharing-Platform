import { NextResponse } from "next/server";
import { checkHealth } from "@/lib/db";

export async function GET() {
  try {
    await checkHealth();
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    console.error("Healthcheck failed:", error);
    return NextResponse.json(
      { ok: false, error: "Database unavailable" },
      { status: 500 }
    );
  }
}
