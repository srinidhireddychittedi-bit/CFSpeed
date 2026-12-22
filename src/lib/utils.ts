import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merge Tailwind class names with conflict resolution. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Build a canonical problem ID from contest ID and problem index. */
export function getProblemId(contestId: number | string, index: string): string {
  return `${contestId}${index}`;
}

/**
 * Parse a problem ID string into its contest ID and index components.
 * Returns null if the format is invalid.
 */
export function parseProblemId(
  problemId: string
): { contestId: string; index: string } | null {
  const match = problemId.match(/^(\d+)([A-Z]\d?)$/);
  if (!match) return null;
  return { contestId: match[1], index: match[2] };
}

/** Map a Codeforces rating to a Tailwind text-color class. */
export function getRankColor(rating: number): string {
  if (rating < 1200) return "text-zinc-400";
  if (rating < 1400) return "text-emerald-500";
  if (rating < 1600) return "text-cyan-400";
  if (rating < 1900) return "text-blue-500";
  if (rating < 2100) return "text-violet-500";
  if (rating < 2400) return "text-orange-400";
  if (rating < 2600) return "text-rose-500";
  return "text-red-500";
}
