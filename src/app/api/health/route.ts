import { NextResponse } from "next/server";

/** GET /api/health — basic liveness check endpoint */
export async function GET() {
  return NextResponse.json(
    { status: "ok", timestamp: new Date().toISOString() },
    { status: 200 }
  );
}
