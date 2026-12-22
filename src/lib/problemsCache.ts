import fs from "fs/promises";
import path from "path";
import { TIER_TO_LEVEL, STATUS_WEIGHT } from "@/lib/constants";
import { getProblemId } from "@/lib/utils";

// ── Types ──────────────────────────────────────────────────────────────────

export interface Problem {
  contest_id: number;
  index: string;
  name: string;
  rating?: number;
  tags: string[];
  stage: string;
  level: string;
  status: string;
  /** Lowercase name for fast case-insensitive search */
  nameLower?: string;
  /** Lowercase tags for fast case-insensitive search */
  tagsLower?: string[];
}

// ── In-memory cache ────────────────────────────────────────────────────────

let problemsCache: Problem[] | null = null;

/** Load all problems from the public/categories directory and cache them. */
async function loadProblemsData(): Promise<Problem[]> {
  if (problemsCache) return problemsCache;

  const categoriesDir = path.join(process.cwd(), "public", "categories");

  try {
    const files = await fs.readdir(categoriesDir);
    const jsonFiles = files.filter((f) => f.endsWith(".json"));

    // Use a Map to deduplicate by problem ID
    const problemMap = new Map<string, Problem>();

    await Promise.all(
      jsonFiles.map(async (file) => {
        const filePath = path.join(categoriesDir, file);
        const stageKey = path.basename(file, ".json");

        try {
          const content = await fs.readFile(filePath, "utf-8");
          const stageData = JSON.parse(content);

          if (!stageData.tiers) return;

          for (const [tierKey, tierData] of Object.entries(stageData.tiers) as [string, any][]) {
            if (!tierData.problems) continue;

            const levelKey = TIER_TO_LEVEL[tierKey] ?? tierKey;

            for (const p of tierData.problems) {
              const pid = getProblemId(p.contest_id, p.index);
              if (problemMap.has(pid)) continue;

              problemMap.set(pid, {
                contest_id: p.contest_id,
                index: p.index,
                name: p.name,
                rating: p.rating,
                tags: p.tags ?? [],
                stage: stageKey,
                level: levelKey,
                status: "unsolved",
                nameLower: p.name.toLowerCase(),
                tagsLower: (p.tags ?? []).map((t: string) => t.toLowerCase()),
              });
            }
          }
        } catch (err) {
          console.error(`[ProblemsCache] Failed to load ${file}:`, err);
        }
      })
    );

    problemsCache = Array.from(problemMap.values());
    return problemsCache;
  } catch (err) {
    console.error("[ProblemsCache] Failed to read categories directory:", err);
    return [];
  }
}

// ── Public API ─────────────────────────────────────────────────────────────

/** Return all problems, marking solved ones using the provided set. */
export async function getProblemsList(solvedSet: Set<string>): Promise<Problem[]> {
  const problems = await loadProblemsData();
  return problems.map((p) => ({
    ...p,
    status: solvedSet.has(getProblemId(p.contest_id, p.index)) ? "solved" : "unsolved",
  }));
}

/** Filter and sort a problem list in-memory. */
export function filterAndSortProblems(
  problems: Problem[],
  search: string,
  levelFilter: string,
  stageFilter: string,
  sortBy: string,
  sortOrder: "asc" | "desc"
): Problem[] {
  const modifier = sortOrder === "asc" ? 1 : -1;
  const lowerSearch = search.toLowerCase();

  const filtered = problems.filter((p) => {
    if (levelFilter && p.level !== levelFilter) return false;
    if (stageFilter && p.stage !== stageFilter) return false;
    if (search) {
      const nameMatch = p.nameLower?.includes(lowerSearch);
      const tagMatch = p.tagsLower?.some((t) => t.includes(lowerSearch));
      if (!nameMatch && !tagMatch) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    if (sortBy === "status") {
      const wa = STATUS_WEIGHT[a.status] ?? 0;
      const wb = STATUS_WEIGHT[b.status] ?? 0;
      return (wa - wb) * modifier;
    }

    const aVal = a[sortBy as keyof Problem];
    const bVal = b[sortBy as keyof Problem];

    // Undefined/null values always sort last in ASC, first in DESC
    if (aVal == null && bVal == null) return 0;
    if (aVal == null) return 1 * modifier;
    if (bVal == null) return -1 * modifier;

    if (typeof aVal === "number" && typeof bVal === "number") {
      return (aVal - bVal) * modifier;
    }

    return String(aVal).localeCompare(String(bVal)) * modifier;
  });

  return filtered;
}
