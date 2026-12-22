import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ExternalLink, TrendingUp, Clock, Target, User as UserIcon } from "lucide-react";
import ActivityHeatmap from "@/components/profile/ActivityHeatmap";
import AuthGuard from "@/components/AuthGuard";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import UnlinkButton from "@/components/profile/UnlinkButton";
import LinkAccountForm from "@/components/profile/LinkAccountForm";
import { getRankColor } from "@/lib/utils";

async function getProfileData(handle: string) {
  try {
    const [userRes, statusRes] = await Promise.allSettled([
      fetch(`https://codeforces.com/api/user.info?handles=${handle}`, {
        next: { revalidate: 300 },
      }),
      fetch(`https://codeforces.com/api/user.status?handle=${handle}&count=500`, {
        next: { revalidate: 300 },
      }),
    ]);

    const userData =
      userRes.status === "fulfilled" && userRes.value.ok
        ? await userRes.value.json()
        : null;
    const statusData =
      statusRes.status === "fulfilled" && statusRes.value.ok
        ? await statusRes.value.json()
        : null;

    return {
      user: userData?.result?.[0] ?? null,
      submissions: statusData?.result ?? [],
    };
  } catch (error) {
    console.error("[profile] Fetch error:", error);
    return null;
  }
}

async function getCFSpeedStats(userId: string) {
  try {
    const [progressRows, user] = await Promise.all([
      prisma.progress.findMany({
        where: { userId },
        select: { status: true, solveTime: true } as any,
      }) as any,
      prisma.user.findUnique({
        where: { id: userId },
        select: { solvedProblemIds: true } as any,
      }) as any,
    ]);

    const rows: any[] = progressRows ?? [];
    const solvedRows = rows.filter((r: any) => r.status === "SOLVED");
    const withTime = solvedRows.filter((r: any) => r.solveTime != null);

    const totalSolved = (user as any)?.solvedProblemIds?.length ?? 0;
    const avgSolveTime =
      withTime.length > 0
        ? Math.round(
            withTime.reduce((s: number, r: any) => s + r.solveTime, 0) /
              withTime.length
          )
        : null;

    // Total training time (sum of all recorded solve times)
    const totalSeconds = withTime.reduce(
      (s: number, r: any) => s + r.solveTime,
      0
    );
    const totalHours = totalSeconds > 0 ? (totalSeconds / 3600).toFixed(1) : null;

    return { totalSolved, avgSolveTime, totalHours };
  } catch {
    return { totalSolved: 0, avgSolveTime: null, totalHours: null };
  }
}

function formatSeconds(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}m ${String(sec).padStart(2, "0")}s`;
}

export default async function ProfilePage() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id as string | undefined;
  const handle = (session?.user as any)?.cfHandle as string | undefined;

  const [profileData, cfSpeedStats] = await Promise.all([
    handle ? getProfileData(handle) : Promise.resolve(null),
    userId ? getCFSpeedStats(userId) : Promise.resolve({ totalSolved: 0, avgSolveTime: null, totalHours: null }),
  ]);

  const cfUser = profileData?.user ?? null;
  const submissions = profileData?.submissions ?? [];
  const rankColor = cfUser?.rating ? getRankColor(cfUser.rating) : "text-white";

  return (
    <AuthGuard>
      <div className="min-h-screen bg-[#09090b] pt-4 md:pt-20 pb-24 md:pb-16 px-4">
        <div className="mx-auto max-w-4xl">

          {/* ── Profile card ── */}
          <div className="rounded-xl bg-[#0d0d0f] border border-white/[0.06] p-4 md:p-8 mb-4 md:mb-6">
            {cfUser ? (
              <div className="flex flex-col sm:flex-row gap-4 md:gap-6">
                {/* Avatar */}
                <div className="flex-shrink-0">
                  <div className="w-16 h-16 md:w-24 md:h-24 rounded-xl overflow-hidden bg-white/[0.04] border border-white/[0.06]">
                    {cfUser.titlePhoto ? (
                      <img
                        src={cfUser.titlePhoto}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <UserIcon className="h-6 w-6 md:h-8 md:w-8 text-zinc-600" />
                      </div>
                    )}
                  </div>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-xs md:text-sm font-medium capitalize ${rankColor}`}>
                      {cfUser.rank ?? "Unrated"}
                    </span>
                  </div>

                  <a
                    href={`https://codeforces.com/profile/${cfUser.handle}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`text-xl md:text-3xl font-semibold ${rankColor} hover:opacity-80 transition-opacity inline-flex items-center gap-2`}
                  >
                    {cfUser.handle}
                    <ExternalLink className="h-3 w-3 md:h-4 md:w-4 text-zinc-600" />
                  </a>

                  {/* CF Stats grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mt-4 md:mt-6">
                    {[
                      {
                        label: "Rating",
                        value: cfUser.rating ?? "—",
                        color: getRankColor(cfUser.rating),
                      },
                      {
                        label: "Max",
                        value: cfUser.maxRating ?? "—",
                        color: getRankColor(cfUser.maxRating),
                      },
                      {
                        label: "Contrib",
                        value:
                          cfUser.contribution != null
                            ? (cfUser.contribution > 0 ? "+" : "") + cfUser.contribution
                            : "—",
                        color:
                          cfUser.contribution >= 0 ? "text-emerald-500" : "text-zinc-500",
                      },
                      {
                        label: "Friends",
                        value: cfUser.friendOfCount ?? "—",
                        color: "text-zinc-300",
                      },
                    ].map(({ label, value, color }) => (
                      <div key={label}>
                        <div className="text-zinc-600 text-[10px] md:text-xs uppercase tracking-wider mb-0.5">
                          {label}
                        </div>
                        <div className={`text-lg md:text-xl font-semibold font-mono ${color}`}>
                          {value}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Footer */}
                  <div className="flex items-center justify-between mt-4 md:mt-6 pt-3 md:pt-4 border-t border-white/[0.04]">
                    <span className="text-[10px] md:text-xs text-zinc-600">
                      Since{" "}
                      {new Date(cfUser.registrationTimeSeconds * 1000).toLocaleDateString(
                        "en-US",
                        { month: "short", year: "numeric" }
                      )}
                    </span>
                    <UnlinkButton />
                  </div>
                </div>
              </div>
            ) : (
              <LinkAccountForm />
            )}
          </div>

          {/* ── Activity heatmap (only when CF linked) ── */}
          {cfUser && (
            <div className="rounded-xl bg-[#0d0d0f] border border-white/[0.06] p-4 md:p-6 mb-4 md:mb-6">
              <h3 className="text-xs font-medium text-zinc-400 uppercase tracking-wider mb-3 md:mb-4">
                Codeforces Activity
              </h3>
              <div className="overflow-x-auto -mx-4 px-4 scrollbar-hide">
                <ErrorBoundary>
                  <ActivityHeatmap submissions={submissions} />
                </ErrorBoundary>
              </div>
            </div>
          )}

          {/* ── CFSpeed Stats (real data) ── */}
          <div className="rounded-xl bg-[#0d0d0f] border border-white/[0.06] p-4 md:p-6">
            <h3 className="text-xs font-medium text-zinc-400 uppercase tracking-wider mb-4 md:mb-6">
              CFSpeed Training Stats
            </h3>
            <div className="grid grid-cols-3 gap-2 md:gap-4">
              {[
                {
                  icon: Clock,
                  color: "text-rose-400",
                  value: cfSpeedStats.totalHours != null ? `${cfSpeedStats.totalHours}h` : "0h",
                  label: "Training Time",
                },
                {
                  icon: Target,
                  color: "text-emerald-400",
                  value: String(cfSpeedStats.totalSolved),
                  label: "CF Solved",
                },
                {
                  icon: TrendingUp,
                  color: "text-orange-400",
                  value: cfSpeedStats.avgSolveTime != null
                    ? formatSeconds(cfSpeedStats.avgSolveTime)
                    : "—",
                  label: "Avg Time",
                },
              ].map(({ icon: Icon, color, value, label }) => (
                <div
                  key={label}
                  className="p-3 md:p-4 rounded-lg bg-white/[0.02] border border-white/[0.04] text-center"
                >
                  <Icon className={`h-4 w-4 md:h-5 md:w-5 ${color} mx-auto mb-2`} />
                  <div className="text-lg md:text-2xl font-semibold font-mono text-white">
                    {value}
                  </div>
                  <div className="text-[10px] md:text-xs text-zinc-600">{label}</div>
                </div>
              ))}
            </div>
            {cfSpeedStats.totalSolved === 0 && (
              <p className="text-center text-xs text-zinc-600 mt-4">
                Start solving problems to see your CFSpeed stats here.
              </p>
            )}
          </div>

        </div>
      </div>
    </AuthGuard>
  );
}
