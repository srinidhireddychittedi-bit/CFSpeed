import { redirect } from "next/navigation";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import LevelCard from "@/components/LevelCard";
import { STAGES, LEVEL_MAPPING } from "@/lib/constants";
import levelsSummary from "../../../public/levels-summary.json";

interface LevelsSummary {
  [stage: string]: {
    percentile_target: string;
    levels: {
      [level: string]: {
        count: number;
        time_range: string;
      };
    };
  };
}

interface PageProps {
  searchParams: Promise<{ stage?: string }>;
}

const summary = levelsSummary as LevelsSummary;

export default async function LevelsPage({ searchParams }: PageProps) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/");

  const params = await searchParams;
  const selectedStage = params.stage ?? "elite";
  const stageData = summary[selectedStage] ?? summary["elite"];
  const stageInfo =
    STAGES.find((s) => s.id === selectedStage) ?? STAGES[0];

  return (
    <div className="min-h-screen bg-[#09090b] pt-4 md:pt-20 pb-24 md:pb-16 px-4">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-6 md:mb-10">
          <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-white mb-1">
            Select Level
          </h1>
          <p className="text-zinc-500 text-sm md:text-base">
            Choose your difficulty tier
          </p>
        </div>

        {/* Stage selector — horizontal scroll on mobile */}
        <div className="mb-6 md:mb-10 -mx-4 px-4 overflow-x-auto scrollbar-hide">
          <div className="inline-flex p-1 rounded-lg bg-[#0d0d0f] border border-white/[0.06] min-w-max">
            {STAGES.map((stage) => (
              <a
                key={stage.id}
                href={`/levels?stage=${stage.id}`}
                className={`px-3 md:px-4 py-2 text-xs md:text-sm font-medium rounded-md transition-all whitespace-nowrap ${
                  selectedStage === stage.id
                    ? "text-white bg-white/[0.08]"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                {stage.name}
              </a>
            ))}
          </div>
        </div>

        {/* Stage info bar */}
        <div className="flex flex-wrap items-center gap-3 md:gap-6 mb-6 md:mb-8 p-3 md:p-4 rounded-lg bg-[#0d0d0f] border border-white/[0.06]">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full bg-gradient-to-r ${stageInfo.color}`} />
            <span className="text-xs md:text-sm font-medium text-white">
              {stageInfo.name}
            </span>
          </div>
          <div className="hidden md:block h-4 w-px bg-white/10" />
          <span className="text-xs md:text-sm text-zinc-500">
            Top {stageData.percentile_target.replace("p", "")}%
          </span>
          <span className="text-xs md:text-sm text-zinc-500 ml-auto">
            {Object.values(stageData.levels)
              .reduce((acc, lvl) => acc + lvl.count, 0)
              .toLocaleString()}{" "}
            problems
          </span>
        </div>

        {/* Level grid — 2 cols on mobile, 4 on desktop */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
          {Object.entries(LEVEL_MAPPING).map(([levelKey, info]) => {
            const levelData = stageData.levels[levelKey];
            if (!levelData) return null;

            return (
              <LevelCard
                key={levelKey}
                level={levelKey}
                tier={info.tier}
                timeRange={levelData.time_range}
                count={levelData.count}
                description={info.name}
                stage={selectedStage}
                color={stageInfo.color}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
