import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import LandingPage from "@/components/LandingPage";
import Dashboard from "@/components/dashboard/Dashboard";

async function getSessionSafe(timeoutMs = 5000) {
  try {
    const session = await Promise.race([
      getServerSession(authOptions),
      new Promise<null>((_, reject) =>
        setTimeout(() => reject(new Error("Session timeout")), timeoutMs)
      ),
    ]);
    return session;
  } catch (error: any) {
    if (error?.digest === "DYNAMIC_SERVER_USAGE") throw error;
    if (process.env.NODE_ENV === "development") {
      console.error("[home] Session fetch failed:", error);
    }
    return null;
  }
}

/** Compute real dashboard stats from the Progress table. */
async function getDashboardData(userId: string) {
  try {
    const [progressRows, user] = await Promise.all([
      prisma.progress.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 200,
      }) as any,
      prisma.user.findUnique({
        where: { id: userId },
        select: { solvedProblemIds: true } as any,
      }) as any,
    ]);

    const rows: any[] = progressRows ?? [];
    const totalSolved = (user as any)?.solvedProblemIds?.length ?? 0;

    // Average solve time (only solved problems with a recorded time)
    const solvedWithTime = rows.filter(
      (r: any) => r.status === "SOLVED" && r.solveTime != null
    );
    const avgSolveTime =
      solvedWithTime.length > 0
        ? Math.round(
            solvedWithTime.reduce((s: number, r: any) => s + r.solveTime!, 0) /
              solvedWithTime.length
          )
        : null;

    // Accuracy = solved / (solved + wrong + timeout) * 100
    const attempted = rows.filter((r: any) =>
      ["SOLVED", "WRONG", "TIMEOUT"].includes(r.status)
    ).length;
    const solved = rows.filter((r: any) => r.status === "SOLVED").length;
    const accuracy = attempted > 0 ? Math.round((solved / attempted) * 100) : 0;

    // Streak: consecutive days with at least one solve ending today/yesterday
    const streak = computeStreak(rows);

    // Last practiced problem
    const lastProblem = rows[0] ?? null;

    return { totalSolved, avgSolveTime, accuracy, streak, lastProblem, rows };
  } catch (err) {
    if (process.env.NODE_ENV === "development") {
      console.error("[home] getDashboardData failed:", err);
    }
    return {
      totalSolved: 0,
      avgSolveTime: null,
      accuracy: 0,
      streak: 0,
      lastProblem: null,
      rows: [],
    };
  }
}

function computeStreak(rows: any[]): number {
  if (rows.length === 0) return 0;

  // Collect unique solved dates (UTC day strings)
  const solvedDays = new Set(
    rows
      .filter((r: any) => r.status === "SOLVED")
      .map((r: any) => new Date(r.createdAt).toISOString().split("T")[0])
  );

  if (solvedDays.size === 0) return 0;

  let streak = 0;
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setUTCDate(d.getUTCDate() - i);
    const key = d.toISOString().split("T")[0];
    if (solvedDays.has(key)) {
      streak++;
    } else {
      // Allow one-day gap only for yesterday (in case they haven't solved today yet)
      if (i === 0) continue;
      break;
    }
  }
  return streak;
}

export default async function Home() {
  const session = await getSessionSafe();
  if (!session) return <LandingPage />;

  const userId = (session.user as any)?.id as string;
  const cfRating = (session.user as any)?.cfRating ?? 0;
  const userName = session.user?.name ?? "there";
  const data = await getDashboardData(userId);

  return (
    <Dashboard
      userName={userName}
      cfRating={cfRating}
      totalSolved={data.totalSolved}
      avgSolveTime={data.avgSolveTime}
      accuracy={data.accuracy}
      streak={data.streak}
      lastProblem={data.lastProblem}
    />
  );
}
