import { ArrowRight, Zap, Target, Clock, Flame, CheckCircle } from "lucide-react";
import Link from "next/link";

// ─── Types ────────────────────────────────────────────────────────────────────

interface DashboardProps {
  userName: string;
  cfRating: number;
  totalSolved: number;
  avgSolveTime: number | null; // seconds, or null if no data
  accuracy: number; // 0–100
  streak: number; // days
  lastProblem: {
    problemId: string;
    stage: string;
    level: string;
    status: string;
    solveTime: number | null;
    createdAt: string;
  } | null;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatSeconds(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}m ${String(sec).padStart(2, "0")}s`;
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  iconColor,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  sub?: string;
  iconColor: string;
}) {
  return (
    <div className="p-5 rounded-xl bg-[#0d0d0f] border border-white/[0.06] flex flex-col gap-3">
      <div className={`w-9 h-9 rounded-lg bg-white/[0.04] flex items-center justify-center`}>
        <Icon className={`h-4 w-4 ${iconColor}`} />
      </div>
      <div>
        <div className="text-2xl font-semibold text-white font-mono tracking-tight">
          {value}
        </div>
        <div className="text-xs text-zinc-500 mt-0.5">{label}</div>
        {sub && <div className="text-xs text-zinc-600 mt-0.5">{sub}</div>}
      </div>
    </div>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
  cta,
  href,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  cta: string;
  href: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center p-8 rounded-xl bg-[#0d0d0f] border border-white/[0.06] text-center">
      <div className="w-12 h-12 rounded-full bg-white/[0.03] border border-white/[0.06] flex items-center justify-center mb-4">
        <Icon className="h-5 w-5 text-zinc-600" />
      </div>
      <p className="text-sm font-medium text-zinc-400 mb-1">{title}</p>
      <p className="text-xs text-zinc-600 mb-5 max-w-xs">{description}</p>
      <Link
        href={href}
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white text-black text-xs font-semibold hover:bg-zinc-100 transition-colors"
      >
        {cta}
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

export default function Dashboard({
  userName,
  cfRating,
  totalSolved,
  avgSolveTime,
  accuracy,
  streak,
  lastProblem,
}: DashboardProps) {
  const firstName = userName.split(" ")[0];

  return (
    <div className="min-h-screen bg-[#09090b] pt-6 md:pt-24 pb-24 md:pb-16 px-4 md:px-8">
      <div className="max-w-5xl mx-auto">

        {/* ── Greeting ── */}
        <div className="mb-8 md:mb-10">
          <h1 className="text-2xl md:text-3xl font-semibold text-white tracking-tight">
            {streak > 0
              ? `Day ${streak} 🔥 Keep it up, ${firstName}`
              : `Welcome, ${firstName}`}
          </h1>
          <p className="text-zinc-500 text-sm mt-1">
            {totalSolved === 0
              ? "Start your first training session to see your progress here."
              : `${totalSolved} problems solved · ${accuracy}% accuracy`}
          </p>
        </div>

        {/* ── Stats row ── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
          <StatCard
            icon={Flame}
            label="Day Streak"
            value={streak === 0 ? "—" : `${streak}d`}
            sub={streak === 0 ? "Solve today to start" : undefined}
            iconColor="text-orange-400"
          />
          <StatCard
            icon={CheckCircle}
            label="Total Solved"
            value={totalSolved === 0 ? "0" : String(totalSolved)}
            sub={totalSolved === 0 ? "No problems yet" : undefined}
            iconColor="text-emerald-400"
          />
          <StatCard
            icon={Target}
            label="Accuracy"
            value={accuracy === 0 ? "—" : `${accuracy}%`}
            sub={accuracy === 0 ? "No attempts yet" : undefined}
            iconColor="text-rose-400"
          />
          <StatCard
            icon={Clock}
            label="Avg Solve Time"
            value={avgSolveTime == null ? "—" : formatSeconds(avgSolveTime)}
            sub={avgSolveTime == null ? "No data yet" : undefined}
            iconColor="text-blue-400"
          />
        </div>

        {/* ── Last problem + Start Training ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">

          {/* Last Problem */}
          {lastProblem ? (
            <div className="p-6 rounded-xl bg-[#0d0d0f] border border-white/[0.06] relative group">
              <div className="text-[10px] font-semibold text-zinc-600 uppercase tracking-wider mb-3">
                Last Practiced
              </div>
              <div className="text-xl font-semibold text-white mb-1 font-mono">
                {lastProblem.problemId}
              </div>
              <div className="flex items-center gap-3 text-xs text-zinc-500 mb-4">
                <span className="capitalize">{lastProblem.stage}</span>
                <span>·</span>
                <span>Level {lastProblem.level}</span>
                <span>·</span>
                <span
                  className={
                    lastProblem.status === "SOLVED"
                      ? "text-emerald-400"
                      : "text-zinc-500"
                  }
                >
                  {lastProblem.status === "SOLVED"
                    ? lastProblem.solveTime != null
                      ? `Solved in ${formatSeconds(lastProblem.solveTime)}`
                      : "Solved"
                    : lastProblem.status === "TIMEOUT"
                    ? "Timed out"
                    : "Not solved"}
                </span>
              </div>
              <Link
                href={`/problems?stage=${lastProblem.stage}&level=${lastProblem.level}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-white transition-colors"
              >
                Continue at this level <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <EmptyState
              icon={Zap}
              title="No problems practiced yet"
              description="Pick a level and start solving to track your speed and accuracy."
              cta="Choose a level"
              href="/levels"
            />
          )}

          {/* Start / Resume Training CTA */}
          <div className="relative p-6 rounded-xl bg-[#0d0d0f] border border-white/[0.06] overflow-hidden flex flex-col justify-between">
            <div className="absolute top-0 right-0 w-40 h-40 bg-rose-500/5 rounded-full blur-[60px] pointer-events-none" />
            <div>
              <div className="text-xs font-semibold text-rose-400 uppercase tracking-wider mb-3">
                {totalSolved === 0 ? "Get Started" : "Keep Going"}
              </div>
              <p className="text-sm text-zinc-400 leading-relaxed">
                {totalSolved === 0
                  ? "Choose a difficulty level and solve your first timed problem."
                  : "Continue training to improve your speed and climb the rankings."}
              </p>
            </div>
            <Link
              href="/levels"
              className="mt-6 inline-flex items-center justify-center gap-2 bg-white text-black px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-zinc-100 transition-colors"
            >
              {totalSolved === 0 ? "Start Training" : "Train Now"}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* ── CF Rating (if linked) ── */}
        {cfRating > 0 && (
          <div className="p-5 rounded-xl bg-[#0d0d0f] border border-white/[0.06] mb-8 flex items-center justify-between">
            <div>
              <div className="text-xs text-zinc-600 uppercase tracking-wider mb-1">
                Codeforces Rating
              </div>
              <div className="text-2xl font-semibold text-white font-mono">
                {cfRating}
              </div>
            </div>
            <Link
              href="/profile"
              className="text-xs text-zinc-500 hover:text-white transition-colors flex items-center gap-1"
            >
              View profile <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        )}

        {/* ── Quick links ── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-12">
          {[
            { label: "Levels", desc: "Choose your difficulty", href: "/levels" },
            { label: "Contest Mode", desc: "5 problems, race the clock", href: "/contest" },
            { label: "All Problems", desc: "Browse the full library", href: "/problems/all" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group p-4 rounded-xl bg-[#0d0d0f] border border-white/[0.06] hover:border-white/[0.1] transition-all"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-white mb-0.5">{item.label}</div>
                  <div className="text-xs text-zinc-600">{item.desc}</div>
                </div>
                <ArrowRight className="h-4 w-4 text-zinc-700 group-hover:text-zinc-400 transition-colors" />
              </div>
            </Link>
          ))}
        </div>

        {/* ── Footer ── */}
        <footer className="border-t border-white/[0.04] pt-8 flex justify-between text-xs text-zinc-700">
          <span>CFSpeed</span>
          <span>© {new Date().getFullYear()}</span>
        </footer>
      </div>
    </div>
  );
}
