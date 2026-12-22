import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { verifyCFHandle } from "@/lib/codeforces";
import { rateLimit } from "@/lib/ratelimit";
import { validateOrigin } from "@/lib/csrf";

export const dynamic = "force-dynamic";

/** POST /api/cf/link — link a Codeforces handle to the current user's account */
export async function POST(request: NextRequest) {
  if (!validateOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const ip = request.headers.get("x-forwarded-for") ?? "127.0.0.1";
  const { allowed } = rateLimit(ip, { limit: 10, windowMs: 60_000 });
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    let { handle } = body;

    if (!handle || typeof handle !== "string") {
      return NextResponse.json({ error: "Handle is required" }, { status: 400 });
    }

    handle = handle.trim();

    // CF handles: 3–24 chars, alphanumeric + underscore + hyphen
    if (handle.length < 3 || handle.length > 24 || !/^[a-zA-Z0-9_-]+$/.test(handle)) {
      return NextResponse.json({ error: "Invalid handle format" }, { status: 400 });
    }

    // Verify handle exists on Codeforces
    const cfUser = await verifyCFHandle(handle);
    if (!cfUser) {
      return NextResponse.json(
        { error: "Codeforces handle not found" },
        { status: 404 }
      );
    }

    // Ensure handle isn't already claimed by another account
    const existing = await prisma.user.findUnique({
      where: { cfHandle: cfUser.handle },
      select: { email: true },
    });

    if (existing && existing.email !== session.user.email) {
      return NextResponse.json(
        { error: "Handle is already linked to another account" },
        { status: 409 }
      );
    }

    // Link handle to the current user, reset sync state for fresh data
    const updated = await prisma.user.update({
      where: { email: session.user.email },
      data: {
        cfHandle: cfUser.handle, // Canonical casing from CF
        cfRating: cfUser.rating ?? 0,
        lastCfSync: null,
        lastSyncedSubmissionId: null,
        solvedProblemIds: [],
      } as any,
      select: { cfHandle: true, cfRating: true },
    });

    return NextResponse.json({ success: true, user: updated });
  } catch (error) {
    console.error("[cf/link] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
