import { prisma } from "@/lib/db";
import { getProblemId } from "@/lib/utils";
import { fetchWithRetry } from "@/lib/api-utils";

// ── Types ──────────────────────────────────────────────────────────────────

export interface CFUser {
  handle: string;
  rating?: number;
  maxRating?: number;
  rank?: string;
  titlePhoto?: string;
  contribution?: number;
  friendOfCount?: number;
  registrationTimeSeconds?: number;
}

export interface Contest {
  id: number;
  name: string;
  type: string;
  phase: string;
  frozen: boolean;
  durationSeconds: number;
  startTimeSeconds: number;
  relativeTimeSeconds: number;
}

// ── Cache helpers ──────────────────────────────────────────────────────────

/**
 * Load a user's solved problem IDs from the database (instant, no CF API call).
 */
export async function getSolvedFromCache(userId: string): Promise<Set<string>> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { solvedProblemIds: true } as any,
  });
  return new Set((user as any)?.solvedProblemIds ?? []);
}

// ── CF API wrappers ────────────────────────────────────────────────────────

/** Verify a Codeforces handle and return the user object, or null if not found. */
export async function verifyCFHandle(handle: string): Promise<CFUser | null> {
  try {
    const res = await fetchWithRetry(
      `https://codeforces.com/api/user.info?handles=${handle}`,
      { next: { revalidate: 3600 } } as any
    );
    const data = await res.json();
    if (data.status === "OK" && data.result.length > 0) {
      return data.result[0] as CFUser;
    }
    return null;
  } catch (error) {
    console.error("[CF] Error verifying handle:", error);
    return null;
  }
}

/** Fetch the next 3 upcoming Codeforces contests (cached for 5 minutes). */
export async function getUpcomingContests(): Promise<Contest[]> {
  try {
    const res = await fetchWithRetry(
      "https://codeforces.com/api/contest.list?gym=false",
      { next: { revalidate: 300 } } as any
    );
    const data = await res.json();
    if (data.status !== "OK") return [];
    return (data.result as Contest[])
      .filter((c) => c.phase === "BEFORE")
      .sort((a, b) => a.startTimeSeconds - b.startTimeSeconds)
      .slice(0, 3);
  } catch (error) {
    console.error("[CF] Error fetching contests:", error);
    return [];
  }
}

/**
 * Fetch all solved and attempted problem IDs for a CF handle.
 * Used for background syncs — can be slow (500–3000ms per batch).
 */
export async function fetchUserSolvedWithStatus(
  handle: string
): Promise<{ solved: Set<string>; attempted: Set<string> }> {
  const solved = new Set<string>();
  const attempted = new Set<string>();
  const BATCH_SIZE = 1000;
  const MAX_PAGES = 10;

  try {
    for (let page = 0, from = 1; page < MAX_PAGES; page++, from += BATCH_SIZE) {
      const res = await fetchWithRetry(
        `https://codeforces.com/api/user.status?handle=${handle}&from=${from}&count=${BATCH_SIZE}`
      );
      const data = await res.json();
      if (data.status !== "OK") break;

      const submissions: any[] = data.result ?? [];
      if (submissions.length === 0) break;

      for (const sub of submissions) {
        if (!sub.problem?.contestId || !sub.problem?.index) continue;
        const pid = getProblemId(sub.problem.contestId, sub.problem.index);
        if (sub.verdict === "OK") {
          solved.add(pid);
        } else {
          attempted.add(pid);
        }
      }

      if (submissions.length < BATCH_SIZE) break;
    }
  } catch (error) {
    console.error("[CF] Error fetching user status:", error);
    throw new Error("Failed to fetch from Codeforces");
  }

  return { solved, attempted };
}
