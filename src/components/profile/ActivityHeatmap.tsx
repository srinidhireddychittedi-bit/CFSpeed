"use client";

import { useMemo } from "react";

interface Submission {
  creationTimeSeconds: number;
  verdict: string;
}

interface ActivityHeatmapProps {
  submissions: Submission[];
}

export default function ActivityHeatmap({ submissions }: ActivityHeatmapProps) {
  const { weeks } = useMemo(() => {
    if (!submissions || submissions.length === 0) return { weeks: [] };

    // Group submissions by calendar day
    const dailyCounts = new Map<string, number>();
    for (const sub of submissions) {
      const date = new Date(sub.creationTimeSeconds * 1000).toISOString().split("T")[0];
      dailyCounts.set(date, (dailyCounts.get(date) ?? 0) + 1);
    }

    // Build a 365-day grid
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - 364);

    const yearDays: { date: string; count: number }[] = [];
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split("T")[0];
      yearDays.push({ date: dateStr, count: dailyCounts.get(dateStr) ?? 0 });
    }

    // Chunk into weeks
    const weeksArr: { date: string; count: number }[][] = [];
    for (let i = 0; i < yearDays.length; i += 7) {
      weeksArr.push(yearDays.slice(i, i + 7));
    }

    return { weeks: weeksArr };
  }, [submissions]);

  const getColor = (count: number) => {
    if (count === 0) return "bg-zinc-800/50";
    if (count === 1) return "bg-green-900";
    if (count < 3) return "bg-green-700";
    if (count < 5) return "bg-green-500";
    return "bg-green-400";
  };

  if (weeks.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-zinc-500 text-sm">No submissions in the last year.</p>
        <p className="text-zinc-600 text-xs mt-1">
          Start solving problems to see your activity!
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex gap-1 overflow-x-auto pb-2 min-w-max">
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-1">
            {week.map((day) => (
              <div
                key={day.date}
                className={`w-3 h-3 rounded-sm ${getColor(day.count)}`}
                title={`${day.date}: ${day.count} submissions`}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="flex justify-end items-center gap-2 mt-2 text-xs text-zinc-500">
        <span>Less</span>
        <div className="w-3 h-3 bg-zinc-800/50 rounded-sm" />
        <div className="w-3 h-3 bg-green-900 rounded-sm" />
        <div className="w-3 h-3 bg-green-700 rounded-sm" />
        <div className="w-3 h-3 bg-green-500 rounded-sm" />
        <div className="w-3 h-3 bg-green-400 rounded-sm" />
        <span>More</span>
      </div>
    </div>
  );
}
