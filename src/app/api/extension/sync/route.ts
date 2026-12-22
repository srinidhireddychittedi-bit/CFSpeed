import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { rateLimit } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

/**
 * POST /api/extension/sync
 * Called by the CFSpeed browser extension to record a problem result
 * (solved / wrong / timeout) in real time.
 */
export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for") ?? "127.0.0.1";
  const { allowed } = rateLimit(ip, { limit: 120, windowMs: 60_000 });
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { verdict, problemId } = body;

    if (!verdict || !problemId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true, solvedProblemIds: true },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Parse problem ID from a CF URL path like /contest/1234/problem/A
    const match = (problemId as string).match(/\/contest\/(\d+)\/problem\/([A-Z]\d?)/);
    if (!match) {
      return NextResponse.json({ error: "Invalid problem ID format" }, { status: 400 });
    }

    const pid = `${match[1]}${match[2]}`;
    const status = verdict === "OK" ? "SOLVED" : verdict === "TIMEOUT" ? "TIMEOUT" : "WRONG";

    // Upsert progress record
    await prisma.progress.upsert({
      where: { userId_problemId: { userId: user.id, problemId: pid } },
      update: { status, attempts: { increment: 1 }, updatedAt: new Date() },
      create: {
        userId: user.id,
        problemId: pid,
        status,
        stage: "unknown",
        level: match[2],
        attempts: 1,
      },
    });

    // Track solved problems in the user's denormalized array for fast lookup
    if (verdict === "OK" && !user.solvedProblemIds.includes(pid)) {
      await prisma.user.update({
        where: { id: user.id },
        data: { solvedProblemIds: { push: pid } },
      });
    }

    return NextResponse.json({
      success: true,
      recorded: { verdict, problemId: pid, status },
    });
  } catch (error) {
    console.error("[extension/sync] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
