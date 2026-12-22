import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { rateLimit } from "@/lib/ratelimit";
import { validateOrigin } from "@/lib/csrf";
import { fetchWithRetry } from "@/lib/api-utils";
import { getProblemId } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface CFSubmission {
  id: number;
  verdict?: string;
  problem?: { contestId?: number; index?: string };
}

/** POST /api/cf/sync — incremental sync of Codeforces solved problems for the current user */
export async function POST(request: NextRequest) {
  if (!validateOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const ip = request.headers.get("x-forwarded-for") ?? "127.0.0.1";
  const { allowed } = rateLimit(ip, { limit: 5, windowMs: 60_000 });
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const session = await getServerSession(authOptions);
  if (!session?.user?.email && !session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const whereClause = session.user.id
      ? { id: session.user.id }
      : { email: session.user.email! };

    const user = await prisma.user.findUnique({
      where: whereClause,
      select: {
        id: true,
        cfHandle: true,
        lastSyncedSubmissionId: true,
        solvedProblemIds: true,
      } as any,
    }) as { id: string; cfHandle: string | null; lastSyncedSubmissionId: number | null; solvedProblemIds: string[] } | null;

    if (!user?.cfHandle) {
      return NextResponse.json({ error: "No CF handle linked" }, { status: 400 });
    }

    const { cfHandle: handle, lastSyncedSubmissionId: lastKnownId } = user;
    const BATCH_SIZE = 100;
    const MAX_PAGES = 50;

    let from = 1;
    let foundExisting = false;
    const newSolvedIds = new Set<string>();
    let maxId = lastKnownId ?? 0;
    let pagesFetched = 0;

    // Fetch submissions incrementally, stopping when we reach already-synced ones
    for (let i = 0; i < MAX_PAGES; i++) {
      pagesFetched++;
      const url = `https://codeforces.com/api/user.status?handle=${handle}&from=${from}&count=${BATCH_SIZE}`;
      const res = await fetchWithRetry(url);
      const data = await res.json();

      if (data.status !== "OK") break;

      const submissions: CFSubmission[] = data.result ?? [];
      if (submissions.length === 0) break;

      for (const sub of submissions) {
        if (sub.id <= (lastKnownId ?? 0)) {
          foundExisting = true;
          continue;
        }
        if (sub.verdict === "OK" && sub.problem?.contestId && sub.problem?.index) {
          if (sub.id > maxId) maxId = sub.id;
          newSolvedIds.add(getProblemId(sub.problem.contestId, sub.problem.index));
        }
      }

      if (foundExisting) break;
      from += BATCH_SIZE;
    }

    if (newSolvedIds.size === 0) {
      return NextResponse.json({ success: true, syncedCount: 0, message: "Up to date" });
    }

    // Optimistic concurrency: read fresh state → merge → write (retry up to 3x)
    const MAX_WRITE_RETRIES = 3;
    for (let attempt = 0; attempt < MAX_WRITE_RETRIES; attempt++) {
      const freshUser = await prisma.user.findUnique({
        where: { id: user.id },
        select: { solvedProblemIds: true, lastSyncedSubmissionId: true } as any,
      }) as { solvedProblemIds: string[]; lastSyncedSubmissionId: number | null } | null;

      if (!freshUser) throw new Error("User record not found during sync");

      const merged = new Set(freshUser.solvedProblemIds);
      for (const id of newSolvedIds) merged.add(id);

      const newLastId = Math.max(maxId, freshUser.lastSyncedSubmissionId ?? 0);

      try {
        await prisma.user.update({
          where: { id: user.id },
          data: {
            solvedProblemIds: Array.from(merged),
            lastSyncedSubmissionId: newLastId,
            lastCfSync: new Date(),
          } as any,
        });

        return NextResponse.json({
          success: true,
          syncedCount: newSolvedIds.size,
          pagesFetched,
          totalSolved: merged.size,
        });
      } catch (writeError) {
        console.warn(`[cf/sync] Write retry ${attempt + 1} for user ${user.id}`);
        if (attempt < MAX_WRITE_RETRIES - 1) {
          await new Promise((r) => setTimeout(r, 50 * Math.pow(2, attempt)));
        }
      }
    }

    throw new Error("Failed to write sync results after retries");
  } catch (error: any) {
    console.error(`[cf/sync] Critical failure for ${session.user?.email}:`, error);
    return NextResponse.json(
      {
        error: "Sync failed",
        details: process.env.NODE_ENV === "development" ? error.message : undefined,
      },
      { status: 500 }
    );
  }
}
