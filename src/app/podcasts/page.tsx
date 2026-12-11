"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { EditorialShell } from "@/components/EditorialShell";
import { usePlayer } from "@/contexts/PlayerContext";
import type { Episode } from "@/lib/types";
import { SearchResult, useTranscriptSearch } from "@/hooks/useTranscriptSearch";

function PodcastBrowserContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlShow = searchParams.get("show");

  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedShow, setSelectedShow] = useState<string | null>(urlShow);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [yearMenuOpen, setYearMenuOpen] = useState(false);
  const [sortBy, setSortBy] = useState<"date" | "title">("date");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const yearMenuRef = useRef<HTMLDivElement>(null);

  const { play, currentEpisode, isPlaying } = usePlayer();
  const { search: fullTextSearch, isReady: searchReady, isLoading: searchLoading } =
    useTranscriptSearch();
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);

  useEffect(() => {
    setSelectedShow(urlShow);
  }, [urlShow]);

  useEffect(() => {
    if (!yearMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (yearMenuRef.current && !yearMenuRef.current.contains(e.target as Node)) {
        setYearMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setYearMenuOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [yearMenuOpen]);

  useEffect(() => {
    if (!search.trim() || !searchReady) {
      setSearchResults([]);
      return;
    }
    setSearchResults(fullTextSearch(search));
  }, [search, searchReady, fullTextSearch]);

  useEffect(() => {
    fetch("/episodes.json")
      .then((res) => res.json())
      .then((data: Episode[]) => {
        setEpisodes(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const showNames = useMemo(() => {
    const counts = new Map<string, number>();
    episodes.forEach((ep) => {
      const normalized = ep.show.toLowerCase() === "other" ? "Other" : ep.show;
      counts.set(normalized, (counts.get(normalized) || 0) + 1);
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => name);
  }, [episodes]);

  const years = useMemo(() => {
    const yearSet = new Set<number>();
    episodes.forEach((ep) => {
      if (ep.date && ep.date.trim()) {
        const y = new Date(ep.date).getFullYear();
        if (!isNaN(y)) yearSet.add(y);
      }
    });
    return Array.from(yearSet).sort((a, b) => b - a);
  }, [episodes]);

  const episodeMap = useMemo(() => {
    const map = new Map<string, Episode>();
    episodes.forEach((ep) => map.set(ep.slug, ep));
    return map;
  }, [episodes]);

  const filteredEpisodes = useMemo(() => {
    const matchesShow = (epShow: string) => {
      if (!selectedShow) return true;
      if (selectedShow === "Other") return epShow.toLowerCase() === "other";
      return epShow === selectedShow;
    };

    if (search.trim() && searchResults.length > 0) {
      return searchResults
        .map((r) => episodeMap.get(r.slug))
        .filter((ep): ep is Episode => ep !== undefined)
        .filter((ep) => matchesShow(ep.show))
        .filter(
          (ep) => !selectedYear || (ep.date && new Date(ep.date).getFullYear() === selectedYear)
        );
    }

    let result = [...episodes];
    if (selectedShow) {
      result = result.filter((ep) => matchesShow(ep.show));
    }
    if (selectedYear) {
      result = result.filter((ep) => ep.date && new Date(ep.date).getFullYear() === selectedYear);
    }
    if (search.trim() && searchResults.length === 0) {
      const q = search.trim().toLowerCase();
      result = result.filter(
        (ep) => ep.title.toLowerCase().includes(q) || ep.show.toLowerCase().includes(q)
      );
    }

    result.sort((a, b) => {
      if (sortBy === "date") {
        const dateA = a.date ? new Date(a.date).getTime() : 0;
        const dateB = b.date ? new Date(b.date).getTime() : 0;
        return sortOrder === "desc" ? dateB - dateA : dateA - dateB;
      }
      return sortOrder === "desc"
        ? b.title.localeCompare(a.title)
        : a.title.localeCompare(b.title);
    });

    return result;
  }, [episodes, episodeMap, selectedShow, selectedYear, search, searchResults, sortBy, sortOrder]);

  const getSnippetForEpisode = (slug: string): string | null => {
    const result = searchResults.find((r) => r.slug === slug);
    return result?.snippet || null;
  };

  const selectShow = (name: string | null) => {
    setSelectedShow(name);
    router.replace(name ? `/podcasts?show=${encodeURIComponent(name)}` : "/podcasts", {
      scroll: false,
    });
  };

  const handlePlay = (episode: Episode) => {
    if (!episode.audioUrl) return;
    play({
      slug: episode.slug,
      title: episode.title,
      show: episode.show,
      audioUrl: episode.audioUrl,
      date: episode.date,
      speakers: episode.speakers || [],
      filePath: episode.filePath,
    });
  };

  return (
    <div className="w-full max-w-[1440px] px-5 py-6 sm:px-8 sm:py-8 xl:px-10">
      <div>
        <h1 className="editorial-h1 text-[#141413]">Interviews</h1>
        <p className="editorial-prose mt-1.5 text-sm sm:text-base">
          Search inside full transcripts or filter by broadcast series and year.
        </p>
      </div>

      {/* Tactile Search & Filter Controls */}
      <div className="win-panel !bg-[#f0ece2] mt-6 p-4 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <label htmlFor="podcast-search" className="sr-only">
              Search inside transcripts
            </label>
            <input
              id="podcast-search"
              type="search"
              placeholder={
                searchReady ? "Search inside full transcripts..." : "Loading transcript index..."
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              disabled={!searchReady && !searchLoading}
              className="win-sunken h-10 w-full px-3.5 font-body text-sm text-[#141413] placeholder:text-[#6e6a62]"
            />
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div ref={yearMenuRef} className="relative shrink-0">
              <button
                id="podcast-year"
                type="button"
                aria-haspopup="listbox"
                aria-expanded={yearMenuOpen}
                aria-label="Filter by year"
                onClick={() => setYearMenuOpen((v) => !v)}
                className="win-btn h-10 min-w-[116px] justify-between px-3 font-body text-xs font-medium text-[#141413] tabular-nums whitespace-nowrap"
              >
                <span>{selectedYear ?? "All years"}</span>
                <svg
                  width="10"
                  height="10"
                  viewBox="0 0 12 12"
                  fill="none"
                  aria-hidden="true"
                  className="shrink-0 text-[#45433e]"
                >
                  <path
                    d="M2.5 4.5L6 8L9.5 4.5"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              {yearMenuOpen ? (
                <div
                  role="listbox"
                  aria-label="Select year"
                  className="win-window absolute right-0 top-full z-30 mt-1 max-h-60 w-32 overflow-y-auto bg-[#faf8f4] p-1"
                >
                  <button
                    type="button"
                    role="option"
                    aria-selected={selectedYear === null}
                    onClick={() => {
                      setSelectedYear(null);
                      setYearMenuOpen(false);
                    }}
                    className={
                      selectedYear === null
                        ? "block w-full cursor-pointer bg-[#1d3557] px-2.5 py-1.5 text-left font-body text-xs font-medium text-[#faf8f4] tabular-nums"
                        : "block w-full cursor-pointer px-2.5 py-1.5 text-left font-body text-xs text-[#141413] hover:bg-[#e8e4da] tabular-nums"
                    }
                  >
                    All years
                  </button>
                  {years.map((year) => (
                    <button
                      key={year}
                      type="button"
                      role="option"
                      aria-selected={selectedYear === year}
                      onClick={() => {
                        setSelectedYear(year);
                        setYearMenuOpen(false);
                      }}
                      className={
                        selectedYear === year
                          ? "block w-full cursor-pointer bg-[#1d3557] px-2.5 py-1.5 text-left font-body text-xs font-medium text-[#faf8f4] tabular-nums"
                          : "block w-full cursor-pointer px-2.5 py-1.5 text-left font-body text-xs text-[#141413] hover:bg-[#e8e4da] tabular-nums"
                      }
                    >
                      {year}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => {
                if (sortBy === "date") {
                  setSortOrder((o) => (o === "desc" ? "asc" : "desc"));
                } else {
                  setSortBy("date");
                  setSortOrder("desc");
                }
              }}
              className="win-btn h-10 shrink-0 px-3.5 text-xs font-medium whitespace-nowrap"
            >
              {sortOrder === "desc" ? "Newest" : "Oldest"}
            </button>
          </div>
        </div>

        {showNames.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => selectShow(null)}
              className={
                !selectedShow
                  ? "win-btn-navy px-3 py-1 text-xs font-semibold"
                  : "win-btn px-3 py-1 text-xs"
              }
            >
              All shows
            </button>
            {showNames.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => selectShow(selectedShow === name ? null : name)}
                className={
                  selectedShow === name
                    ? "win-btn-navy px-3 py-1 text-xs font-semibold"
                    : "win-btn px-3 py-1 text-xs"
                }
              >
                {name}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* Dense 2-Column Episode Grid */}
      <div className="mt-8">
        {loading ? (
          <p className="font-body text-sm text-[#6e6a62]">Loading archive...</p>
        ) : filteredEpisodes.length === 0 ? (
          <p className="py-10 font-body text-sm text-[#6e6a62]">
            No matching interviews. Try adjusting the search or filter.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {filteredEpisodes.map((episode) => {
              const isCurrentlyPlaying = currentEpisode?.slug === episode.slug && isPlaying;
              const snippet = search.trim() ? getSnippetForEpisode(episode.slug) : null;

              const parsedDate =
                episode.date && !isNaN(new Date(episode.date).getTime())
                  ? new Date(episode.date).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })
                  : null;

              return (
                <article
                  key={episode.slug}
                  className="win-panel flex flex-col justify-between p-4"
                >
                  <div>
                    <div className="font-body text-xs leading-4 text-[#6e6a62] tabular-nums">
                      {episode.show}
                      {parsedDate ? ` · ${parsedDate}` : ""}
                    </div>
                    <Link
                      href={`/episode/${encodeURIComponent(episode.slug)}`}
                      className="group mt-1.5 block"
                    >
                      <h2 className="font-serif text-lg font-medium leading-6 text-[#141413] group-hover:text-[#1d3557] group-hover:underline group-hover:underline-offset-4">
                        {episode.title.replace(/\\+"/g, '"')}
                      </h2>
                    </Link>
                    {snippet ? (
                      <p className="mt-1.5 line-clamp-2 font-body text-xs leading-5 text-[#45433e]">
                        {snippet}
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-3 flex items-center gap-2 pt-2 font-body text-xs">
                    {episode.audioUrl ? (
                      <button
                        type="button"
                        onClick={() => handlePlay(episode)}
                        className="win-btn px-2.5 py-1 text-xs font-medium"
                      >
                        {isCurrentlyPlaying ? "Pause" : "Listen"}
                      </button>
                    ) : null}
                    <Link
                      href={`/episode/${encodeURIComponent(episode.slug)}`}
                      className="win-btn px-2.5 py-1 text-xs text-[#45433e]"
                    >
                      Read transcript →
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function PodcastBrowser() {
  return (
    <EditorialShell>
      <Suspense
        fallback={
          <div className="w-full max-w-[1440px] px-5 py-12 sm:px-8 xl:px-10 font-body text-sm text-[#6e6a62]">
            Loading interviews...
          </div>
        }
      >
        <PodcastBrowserContent />
      </Suspense>
    </EditorialShell>
  );
}
