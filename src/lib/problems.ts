import fs from "fs/promises";
import path from "path";
import { getProblemId } from "@/lib/utils";
import { unstable_cache } from "next/cache";

/**
 * Load and cache a stage's problem data from disk.
 * Results are cached for 1 hour so repeated requests are instant.
 */
const getStageData = unstable_cache(
  async (stage: string) => {
    const filePath = path.join(process.cwd(), "public", "categories", `${stage}.json`);
    try {
      const content = await fs.readFile(filePath, "utf-8");
      return JSON.parse(content);
    } catch (error) {
      console.error(`[problems] Failed to load stage "${stage}":`, error);
      return null;
    }
  },
  ["stage-data"],
  { revalidate: 3600, tags: ["stages"] }
);

/**
 * Pick a random unsolved problem for the given stage / level / tier.
 * Returns null if no eligible problems are found.
 */
export async function getRandomProblem(
  stage: string,
  level: string,
  tier: string,
  excludeSet?: Set<string>
) {
  const stageData = await getStageData(stage);
  if (!stageData) return null;

  const tierData = stageData.tiers?.[tier];
  if (!tierData?.problems?.length) return null;

  // Filter out already-solved problems
  let candidates: any[] = tierData.problems;
  if (excludeSet && excludeSet.size > 0) {
    candidates = candidates.filter(
      (p: any) => !excludeSet.has(getProblemId(p.contest_id, p.index))
    );
  }

  if (candidates.length === 0) return null;

  const randomIndex = Math.floor(Math.random() * candidates.length);
  const problem = candidates[randomIndex];

  return {
    ...problem,
    targetTime: problem.times[stageData.percentile_target],
  };
}
