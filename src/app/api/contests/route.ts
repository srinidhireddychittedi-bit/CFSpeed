import { NextResponse } from "next/server";
import { getUpcomingContests } from "@/lib/codeforces";

// Cache this route at the edge for 5 minutes
export const revalidate = 300;

/** GET /api/contests — returns the next 3 upcoming Codeforces contests */
export async function GET() {
  try {
    const contests = await getUpcomingContests();
    return NextResponse.json(contests, {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (error) {
    console.error("[contests] Error:", error);
    // Graceful degradation — return empty array rather than 5xx
    return NextResponse.json([], { status: 200 });
  }
}
