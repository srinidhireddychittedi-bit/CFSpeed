import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getSolvedFromCache } from "@/lib/codeforces";
import { prisma } from "@/lib/db";
import { getProblemsList, filterAndSortProblems } from "@/lib/problemsCache";
import { rateLimit } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

/** GET /api/problems/list — paginated, filtered, sorted problem list with solved status overlay */
export async function GET(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for") ?? "127.0.0.1";
  const { allowed } = rateLimit(ip, { limit: 60, windowMs: 60_000 });
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const session = await getServerSession(authOptions);

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1"));
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") ?? "20")));
  const search = searchParams.get("search") ?? "";
  const levelFilter = searchParams.get("level") ?? "";
  const stageFilter = searchParams.get("stage") ?? "";
  const sortBy = searchParams.get("sortBy") ?? "rating";
  const sortOrder = (searchParams.get("sortOrder") ?? "asc") as "asc" | "desc";

  try {
    let solvedSet = new Set<string>();

    if (session?.user?.email) {
      const user = await prisma.user.findUnique({
        where: { email: session.user.email },
        select: { id: true },
      });
      if (user) {
        solvedSet = await getSolvedFromCache(user.id);
      }
    }

    const allProblems = await getProblemsList(solvedSet);
    const filtered = filterAndSortProblems(
      allProblems,
      search,
      levelFilter,
      stageFilter,
      sortBy,
      sortOrder
    );

    const total = filtered.length;
    const startIndex = (page - 1) * limit;
    const paginated = filtered.slice(startIndex, startIndex + limit);

    return NextResponse.json({
      problems: paginated,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      user: session?.user?.cfHandle ?? null,
    });
  } catch (error: any) {
    console.error("[problems/list] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch problems", details: error.message },
      { status: 500 }
    );
  }
}
