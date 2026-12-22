"use client";

import { useState, useEffect } from "react";
import { Search, ChevronLeft, ChevronRight, ExternalLink, Check, X } from "lucide-react";
import { STAGES } from "@/lib/constants";
import AuthGuard from "@/components/AuthGuard";

interface Problem {
  contest_id: number;
  index: string;
  name: string;
  rating?: number;
  tags: string[];
  stage: string;
  level: string;
  status?: string;
}

export default function ProblemsListPage() {
  const [problems, setProblems] = useState<Problem[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedStage, setSelectedStage] = useState("");
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" }>({
    key: "rating",
    direction: "asc",
  });

  // Debounce search to avoid hammering the API
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 500);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();
    fetchProblems(controller.signal);
    return () => controller.abort();
  }, [page, debouncedSearch, selectedStage, sortConfig]);

  const fetchProblems = async (signal?: AbortSignal) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "20",
        search: debouncedSearch,
        stage: selectedStage,
        sortBy: sortConfig.key,
        sortOrder: sortConfig.direction,
      });
      const res = await fetch(`/api/problems/list?${params}`, { signal });
      const data = await res.json();
      if (res.ok && Array.isArray(data.problems)) {
        setProblems(data.problems);
        setTotal(data.total);
      } else {
        setProblems([]);
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setProblems([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (key: string) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  const StatusIcon = ({ status }: { status?: string }) => {
    if (status === "solved")
      return (
        <div className="w-5 h-5 rounded-full bg-emerald-500/10 flex items-center justify-center">
          <Check className="h-3 w-3 text-emerald-500" />
        </div>
      );
    if (status === "wrong")
      return (
        <div className="w-5 h-5 rounded-full bg-red-500/10 flex items-center justify-center">
          <X className="h-3 w-3 text-red-500" />
        </div>
      );
    return <div className="w-5 h-5 rounded-full border border-zinc-800" />;
  };

  return (
    <AuthGuard>
      <div className="min-h-screen bg-[#09090b] pt-4 md:pt-20 pb-24 md:pb-16 px-4">
        <div className="mx-auto max-w-6xl">
          {/* Header */}
          <div className="mb-4 md:mb-6">
            <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-white mb-1">
              Problems
            </h1>
            <p className="text-zinc-500 text-sm">
              {total > 0 ? `${total.toLocaleString()} available` : "Loading…"}
            </p>
          </div>

          {/* Filters */}
          <div className="flex gap-2 md:gap-3 mb-4 md:mb-6">
            <select
              value={selectedStage}
              onChange={(e) => {
                setSelectedStage(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2.5 rounded-lg bg-[#0d0d0f] border border-white/[0.06] text-xs md:text-sm text-zinc-300 focus:outline-none"
            >
              <option value="">All Stages</option>
              {STAGES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-600" />
              <input
                type="text"
                placeholder="Search problems…"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#0d0d0f] border border-white/[0.06] text-sm text-white placeholder-zinc-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Table + Cards */}
          <div
            className={`rounded-xl bg-[#0d0d0f] border border-white/[0.06] overflow-hidden transition-opacity duration-200 ${
              loading ? "opacity-50" : "opacity-100"
            }`}
            aria-busy={loading}
          >
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-white/[0.06]">
                    <th className="px-4 py-3 w-12" />
                    <th
                      className="px-4 py-3 text-xs font-medium text-zinc-500 uppercase cursor-pointer"
                      onClick={() => handleSort("rating")}
                    >
                      Rating{" "}
                      {sortConfig.key === "rating" &&
                        (sortConfig.direction === "asc" ? "↑" : "↓")}
                    </th>
                    <th
                      className="px-4 py-3 text-xs font-medium text-zinc-500 uppercase cursor-pointer"
                      onClick={() => handleSort("name")}
                    >
                      Problem{" "}
                      {sortConfig.key === "name" &&
                        (sortConfig.direction === "asc" ? "↑" : "↓")}
                    </th>
                    <th className="px-4 py-3 text-xs font-medium text-zinc-500 uppercase">
                      Stage
                    </th>
                    <th className="px-4 py-3 text-xs font-medium text-zinc-500 uppercase">
                      Tags
                    </th>
                    <th className="px-4 py-3 w-20" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.03]">
                  {loading ? (
                    [...Array(10)].map((_, i) => (
                      <tr key={i}>
                        {[...Array(6)].map((_, j) => (
                          <td key={j} className="px-4 py-3.5">
                            <div className="h-4 w-full max-w-[120px] rounded bg-white/[0.04] skeleton" />
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : problems.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-16 text-center text-zinc-600">
                        No problems found
                      </td>
                    </tr>
                  ) : (
                    problems.map((problem) => (
                      <tr
                        key={`${problem.contest_id}-${problem.index}`}
                        className="hover:bg-white/[0.02]"
                      >
                        <td className="px-4 py-3.5">
                          <StatusIcon status={problem.status} />
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="font-mono text-sm font-medium text-rose-400">
                            {problem.rating ?? "—"}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-medium text-white text-sm">{problem.name}</div>
                          <div className="text-zinc-600 text-xs">
                            {problem.contest_id}
                            {problem.index}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="text-xs text-zinc-400">
                            {problem.stage.toUpperCase()} · {problem.level}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex gap-1">
                            {problem.tags.slice(0, 2).map((tag, i) => (
                              <span
                                key={i}
                                className="text-[10px] text-zinc-600 bg-white/[0.03] px-1.5 py-0.5 rounded"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <a
                            href={`https://codeforces.com/contest/${problem.contest_id}/problem/${problem.index}`}
                            target="_blank"
                            className="text-xs text-zinc-500 hover:text-white flex items-center gap-1 transition-colors"
                          >
                            Solve <ExternalLink className="h-3 w-3" />
                          </a>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden divide-y divide-white/[0.03]">
              {loading ? (
                [...Array(6)].map((_, i) => (
                  <div key={i} className="p-4">
                    <div className="h-4 w-32 rounded bg-white/[0.04] skeleton mb-2" />
                    <div className="h-3 w-20 rounded bg-white/[0.04] skeleton" />
                  </div>
                ))
              ) : problems.length === 0 ? (
                <div className="p-12 text-center text-zinc-600">No problems found</div>
              ) : (
                problems.map((problem) => (
                  <a
                    key={`${problem.contest_id}-${problem.index}`}
                    href={`https://codeforces.com/contest/${problem.contest_id}/problem/${problem.index}`}
                    target="_blank"
                    className="flex items-center gap-3 p-4 active:bg-white/[0.02]"
                  >
                    <div className="flex-shrink-0">
                      <StatusIcon status={problem.status} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-xs font-medium text-indigo-400">
                          {problem.rating ?? "—"}
                        </span>
                        <span className="text-xs text-zinc-600">
                          {problem.stage.toUpperCase()}
                        </span>
                      </div>
                      <div className="font-medium text-white text-sm truncate">
                        {problem.name}
                      </div>
                    </div>
                    <ExternalLink className="h-4 w-4 text-zinc-600 flex-shrink-0" />
                  </a>
                ))
              )}
            </div>

            {/* Pagination */}
            <div className="px-4 py-3 border-t border-white/[0.06] flex items-center justify-between">
              <span className="text-xs text-zinc-600">
                {(page - 1) * 20 + 1}–{Math.min(page * 20, total)} of{" "}
                {total.toLocaleString()}
              </span>
              <div className="flex gap-1">
                <button
                  disabled={page === 1 || loading}
                  onClick={() => setPage((p) => p - 1)}
                  className="p-2 rounded-md bg-white/[0.04] hover:bg-white/[0.08] disabled:opacity-30 text-zinc-400"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  disabled={page * 20 >= total || loading}
                  onClick={() => setPage((p) => p + 1)}
                  className="p-2 rounded-md bg-white/[0.04] hover:bg-white/[0.08] disabled:opacity-30 text-zinc-400"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AuthGuard>
  );
}
