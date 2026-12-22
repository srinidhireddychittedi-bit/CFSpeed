import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getSolvedFromCache } from "@/lib/codeforces";
import { prisma } from "@/lib/db";
import { getRandomProblem } from "@/lib/problems";
import { LEVEL_MAPPING } from "@/lib/constants";

/** GET /api/problems/next?stage=elite&level=A — returns a random unsolved problem */
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  const { searchParams } = new URL(request.url);
  const stage = searchParams.get("stage");
  const level = searchParams.get("level");

  if (!stage || !level) {
    return NextResponse.json({ error: "Missing stage or level" }, { status: 400 });
  }

  const levelInfo = LEVEL_MAPPING[level.toUpperCase()];
  if (!levelInfo) {
    return NextResponse.json({ error: "Invalid level" }, { status: 400 });
  }

  try {
    // Get solved problems from cache (<10ms) to exclude from random selection
    let excludeSet = new Set<string>();
    if (session?.user?.email) {
      const user = await prisma.user.findUnique({
        where: { email: session.user.email },
        select: { id: true },
      });
      if (user) {
        excludeSet = await getSolvedFromCache(user.id);
      }
    }

    const problem = await getRandomProblem(stage, level.toUpperCase(), levelInfo.tier, excludeSet);

    if (!problem) {
      return NextResponse.json(
        { error: "No problems found (or all solved!)" },
        { status: 404 }
      );
    }

    return NextResponse.json(problem);
  } catch (error) {
    console.error("[problems/next] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
