import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import Link from "next/link";
import { ArrowRight, BarChart3, Layers, Trophy, Zap } from "lucide-react";

async function getProgressStats(userId: string) {
  try {
    const rows = await prisma.progress.findMany({
      where: { userId },
      select: {
        status: true,
        solveTime: true,
        stage: true,
        level: true,
        createdAt: true,
      } as any,
    }) as any[];

    if (!rows.length) return null;

    const solved = rows.filter((r: any) => r.status === "SOLVED");
    const withTime = solved.filter((r: any) => r.solveTime != null);
    const attempted = rows.filter((r: any) =>
      ["SOLVED", "WRONG", "TIMEOUT"].includes(r.status)
    );

    const accuracy =
      attempted.length > 0
        ? Math.round((solved.length / attempted.length) * 100)
        : 0;

    const avgSolveTime =
      withTime.length > 0
        ? Math.round(
            withTime.reduce((s: number, r: any) => s + r.solveTime, 0) /
              withTime.length
          )
        : null;

    // Stage breakdown
    const stageMap: Record<string, { solved: number; attempted: number }> = {};
    for (const r of rows) {
      if (!stageMap[r.stage]) stageMap[r.stage] = { solved: 0, attempted: 0 };
      if (["SOLVED", "WRONG", "TIMEOUT"].includes(r.status))
        stageMap[r.stage].attempted++;
      if (r.status === "SOLVED") stageMap[r.stage].solved++;
    }

    return { solved: solved.length, attempted: attempted.length, accuracy, avgSolveTime, stageMap };
  } catch {
    return null;
  }
}

function formatSeconds(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}m ${String(sec).padStart(2, "0")}s`;
}

export default async function ProgressPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/");

  const userId = (session.user as any)?.id as string;
  const stats = await getProgressStats(userId);

  if (!stats) {
    return (
      <div className="min-h-screen bg-[#09090b] pt-6 md:pt-24 pb-24 md:pb-16 px-4 md:px-8">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-2xl md:text-3xl font-semibold text-white tracking-tight mb-2">
            Progress
          </h1>
          <p className="text-zinc-500 text-sm mb-12">
            Your training analytics will appear here.
          </p>

          {/* Empty state */}
          <div className="rounded-2xl bg-[#0d0d0f] border border-white/[0.06] p-10 md:p-16 text-center">
            <div className="w-16 h-16 rounded-2xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-center mx-auto mb-6">
              <BarChart3 className="h-7 w-7 text-zinc-600" />
            </div>
            <h2 className="text-lg font-semibold text-white mb-2">
              No training data yet
            </h2>
            <p className="text-sm text-zinc-500 max-w-sm mx-auto mb-8">
              Solve your first problem to start tracking your accuracy, solve times, and progress across difficulty levels.
            </p>
            <Link
              href="/levels"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-black text-sm font-semibold hover:bg-zinc-100 transition-colors"
            >
              Start your first session
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* What you'll see */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { icon: Zap, title: "Solve Speed", desc: "Track your average time per problem by level." },
              { icon: Layers, title: "Level Breakdown", desc: "See accuracy and progress across A–H levels." },
              { icon: Trophy, title: "Streaks", desc: "Build a consistent daily practice habit." },
            ].map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="p-5 rounded-xl bg-[#0d0d0f] border border-white/[0.04] text-center"
              >
                <Icon className="h-5 w-5 text-zinc-600 mx-auto mb-3" />
                <div className="text-sm font-medium text-zinc-400 mb-1">{title}</div>
                <div className="text-xs text-zinc-600">{desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Has real data — show it
  const stageOrder = ["elite", "excellent", "standard", "basic", "learning", "beginner"];

  return (
    <div className="min-h-screen bg-[#09090b] pt-6 md:pt-24 pb-24 md:pb-16 px-4 md:px-8">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl md:text-3xl font-semibold text-white tracking-tight mb-2">
          Progress
        </h1>
        <p className="text-zinc-500 text-sm mb-10">
          Your training analytics
        </p>

        {/* Top stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
          {[
            { label: "Solved", value: String(stats.solved) },
            { label: "Attempted", value: String(stats.attempted) },
            { label: "Accuracy", value: `${stats.accuracy}%` },
            {
              label: "Avg Time",
              value: stats.avgSolveTime != null ? formatSeconds(stats.avgSolveTime) : "—",
            },
          ].map(({ label, value }) => (
            <div
              key={label}
              className="p-5 rounded-xl bg-[#0d0d0f] border border-white/[0.06] text-center"
            >
              <div className="text-2xl font-semibold text-white font-mono mb-1">{value}</div>
              <div className="text-xs text-zinc-600">{label}</div>
            </div>
          ))}
        </div>

        {/* Stage breakdown */}
        <div className="rounded-xl bg-[#0d0d0f] border border-white/[0.06] p-6">
          <h2 className="text-sm font-medium text-zinc-400 uppercase tracking-wider mb-5">
            By Stage
          </h2>
          <div className="space-y-4">
            {stageOrder
              .filter((s) => stats.stageMap[s])
              .map((stage) => {
                const { solved, attempted } = stats.stageMap[stage];
                const pct = attempted > 0 ? Math.round((solved / attempted) * 100) : 0;
                return (
                  <div key={stage}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-sm font-medium text-zinc-300 capitalize">{stage}</span>
                      <span className="text-xs text-zinc-500">
                        {solved}/{attempted} · {pct}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/[0.04] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-rose-500 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </div>
    </div>
  );
}
