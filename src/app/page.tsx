"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { EditorialShell } from "@/components/EditorialShell";
import { usePlayer } from "@/contexts/PlayerContext";
import { WIKI_CATEGORIES, cleanTitleText, cleanTldrText } from "@/lib/navData";
import { BOOK_META } from "@/data/book";
import {
  cleanEditorialText,
  recipeArticles,
  recipes,
  recipeCategoryMeta,
} from "@/lib/recipesData";
import type { Episode } from "@/lib/types";

interface WikiArticleSummary {
  slug: string;
  title: string;
  category?: string;
  tldr?: string;
  wordCount?: number;
}

const VERBATIM_STAPLES = recipeArticles
  .filter((a) => a.tier === "verbatim")
  .slice(0, 4);

function categoryOf(article: WikiArticleSummary): string {
  if (article.slug.includes("/")) return article.slug.split("/")[0].toLowerCase();
  if (article.category) return article.category.toLowerCase().replace(/s?$/, "s");
  return "other";
}

function categoryLabel(key: string): string {
  const found = WIKI_CATEGORIES.find((c) => c.key === key);
  return found ? found.label : key.charAt(0).toUpperCase() + key.slice(1);
}

function formatEpisodeDate(dateStr?: string): string | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function HomeContent() {
  const urlParams = useSearchParams();
  const initialQuery = urlParams.get("q") || "";
  const forceLocked = urlParams.get("preview") === "locked";

  const [allEpisodes, setAllEpisodes] = useState<Episode[]>([]);
  const [featuredEpisodes, setFeaturedEpisodes] = useState<Episode[]>([]);
  const [wikiArticles, setWikiArticles] = useState<WikiArticleSummary[]>([]);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [showBookBanner, setShowBookBanner] = useState(true);

  const [bonusEmail, setBonusEmail] = useState("");
  const [bonusStatus, setBonusStatus] = useState<"idle" | "submitting" | "done" | "error">("idle");
  const [bonusMessage, setBonusMessage] = useState("");
  const [bonusUnlocked, setBonusUnlocked] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const { play, currentEpisode, isPlaying } = usePlayer();

  useEffect(() => {
    if (typeof window !== "undefined") {
      setBonusUnlocked(window.localStorage.getItem("rpw-bonus-unlocked") === "1");
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    const q = urlParams.get("q");
    if (q !== null) {
      setSearchQuery(q);
    }
  }, [urlParams]);

  useEffect(() => {
    fetch("/api/wiki/index")
      .then((res) => res.json())
      .then((data) => {
        setWikiArticles(data.articles || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch("/episodes.json")
      .then((res) => res.json())
      .then((data: Episode[]) => {
        setAllEpisodes(data);
        const showMap = new Map<string, Episode[]>();
        data.forEach((ep: Episode) => {
          const existing = showMap.get(ep.show) || [];
          existing.push(ep);
          showMap.set(ep.show, existing);
        });

        const picks: Episode[] = [];
        const shows = Array.from(showMap.entries())
          .sort((a, b) => b[1].length - a[1].length)
          .slice(0, 6);

        shows.forEach(([, eps]) => {
          const named = eps.find(
            (e) =>
              !e.title.match(
                /^Ask the Herb Doctor: (January|February|March|April|May|June|July|August|September|October|November|December) \d{4}/
              )
          );
          if (named) picks.push(named);
          else if (eps[0]) picks.push(eps[0]);
        });

        setFeaturedEpisodes(picks.slice(0, 6));
      })
      .catch(() => {});
  }, []);

  const topEntriesByCategory = useMemo(() => {
    const grouped: Record<string, WikiArticleSummary[]> = {};
    for (const a of wikiArticles) {
      const c = categoryOf(a);
      if (!grouped[c]) grouped[c] = [];
      grouped[c].push(a);
    }
    const result: Record<string, WikiArticleSummary[]> = {};
    for (const key of Object.keys(grouped)) {
      result[key] = grouped[key]
        .slice()
        .sort((a, b) => {
          const diff = (b.wordCount || 0) - (a.wordCount || 0);
          if (diff !== 0) return diff;
          return a.title.localeCompare(b.title);
        })
        .slice(0, 4);
    }
    return result;
  }, [wikiArticles]);

  const query = searchQuery.trim().toLowerCase();

  const matchingArticles = useMemo(() => {
    if (!query) return [];
    return wikiArticles
      .filter(
        (a) =>
          a.title.toLowerCase().includes(query) ||
          a.slug.toLowerCase().includes(query) ||
          (a.tldr && a.tldr.toLowerCase().includes(query))
      )
      .sort((a, b) => a.title.localeCompare(b.title))
      .slice(0, 36);
  }, [wikiArticles, query]);

  const matchingRecipes = useMemo(() => {
    if (!query) return [];
    const matchedArticles = recipeArticles
      .filter(
        (a) =>
          a.title.toLowerCase().includes(query) ||
          a.tldr.toLowerCase().includes(query)
      )
      .map((a) => ({
        id: a.id,
        title: cleanEditorialText(a.title),
        meta: a.tier === "verbatim" ? "Ray Peat · Quoted, with notes" : "Kitchen Reference",
        blurb: cleanEditorialText(a.tldr),
      }));
    const matchedCards = recipes
      .filter(
        (r) =>
          r.title.toLowerCase().includes(query) ||
          r.blurb.toLowerCase().includes(query) ||
          (r.contributor ?? "").toLowerCase().includes(query)
      )
      .slice(0, 18)
      .map((r) => ({
        id: r.id,
        title: cleanEditorialText(r.title),
        meta: recipeCategoryMeta(r.category).label,
        blurb: cleanEditorialText(r.blurb),
      }));
    return [...matchedArticles, ...matchedCards].slice(0, 18);
  }, [query]);

  const matchingEpisodes = useMemo(() => {
    if (!query) return [];
    return allEpisodes
      .filter(
        (ep) =>
          ep.title.toLowerCase().includes(query) ||
          ep.show.toLowerCase().includes(query)
      )
      .slice(0, 18);
  }, [allEpisodes, query]);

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

  async function handleHomeBonusSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!bonusEmail.trim() || bonusStatus === "submitting") return;
    setBonusStatus("submitting");
    setBonusMessage("");
    try {
      const res = await fetch("/api/book/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: bonusEmail.trim(),
          source: "wiki-home-hero",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not unlock right now.");
      if (typeof window !== "undefined") {
        window.localStorage.setItem("rpw-bonus-unlocked", "1");
      }
      setBonusUnlocked(true);
      setBonusStatus("done");
      setBonusMessage(
        cleanEditorialText(
          data.message || "Your Chapter 4 Coffee PDF is ready."
        )
      );
    } catch (err) {
      setBonusMessage(
        err instanceof Error ? cleanEditorialText(err.message) : "Could not unlock right now."
      );
      setBonusStatus("error");
    }
  }

  const showHomeBonusForm = !hydrated || !bonusUnlocked || forceLocked;

  return (
    <div className="w-full max-w-[1440px] px-5 py-6 sm:px-8 sm:py-8 xl:px-10 space-y-10">
      {/* 1. Prominent Book & Inline Bonus Signup Window */}
      {showBookBanner ? (
        <section aria-label="Featured book">
          <div className="win-window overflow-hidden">
            <div className="win-titlebar">
              <span className="truncate">The Elusive Quest for the Ray Peat Diet</span>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowBookBanner(false)}
                  aria-label="Minimize book banner"
                  className="win-ctrl"
                >
                  _
                </button>
                <button
                  type="button"
                  onClick={() => setShowBookBanner(false)}
                  aria-label="Close book banner"
                  className="win-ctrl"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="bg-[#faf8f4] px-5 pt-5 pb-7 sm:px-7 sm:pt-6 sm:pb-8">
              <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:gap-8">
                {/* Large Book Cover with Hovering "Get the Book" CTA */}
                <div className="relative mx-auto w-48 shrink-0 pb-7 sm:mx-0 sm:w-52 sm:pb-8 lg:w-56 group">
                  <Link href="/book" className="block">
                    <Image
                      src="/book/cover-front.jpg"
                      alt="Cover of The Elusive Quest for the Ray Peat Diet"
                      width={960}
                      height={1440}
                      priority
                      className="aspect-[2/3] w-full object-cover shadow-[0_18px_38px_-10px_rgba(20,20,19,0.34)] transition-transform duration-200 group-hover:-translate-y-0.5"
                    />
                  </Link>
                  <Link
                    href="/book"
                    className="win-btn-gold absolute inset-x-3 bottom-0 px-3 py-2 text-center font-body text-xs font-semibold shadow-[0_6px_16px_rgba(20,20,19,0.3)] sm:text-sm whitespace-nowrap"
                  >
                    Get the Book →
                  </Link>
                </div>

                {/* Single Clear Pitch + Direct Inline Email Signup */}
                <div className="min-w-0 flex-1 space-y-3">
                  <h2 className="font-serif text-2xl font-medium leading-tight tracking-tight text-[#141413] sm:text-3xl lg:text-[34px]">
                    The Ray Peat Diet, in his own words.
                  </h2>
                  <p className="max-w-[58ch] font-body text-sm leading-6 text-[#45433e] sm:text-base">
                    Four decades of interviews, letters, and newsletters in one 348-page print book.
                    Enter your email to get Chapter 4 (Coffee) free.
                  </p>

                  {showHomeBonusForm ? (
                    <form onSubmit={handleHomeBonusSubmit} className="max-w-[560px] pt-1">
                      <div className="flex flex-col gap-2.5 sm:flex-row">
                        <label htmlFor="home-bonus-email" className="sr-only">
                          Email address for free Chapter 4 PDF
                        </label>
                        <input
                          id="home-bonus-email"
                          type="email"
                          required
                          value={bonusEmail}
                          onChange={(e) => setBonusEmail(e.target.value)}
                          placeholder="you@email.com"
                          className="win-sunken h-11 w-full min-w-0 sm:flex-1 px-3.5 font-body text-sm text-[#141413] placeholder:text-[#6e6a62]"
                        />
                        <button
                          type="submit"
                          disabled={bonusStatus === "submitting"}
                          className="win-btn-navy h-11 px-5 font-body text-xs font-semibold sm:text-sm sm:whitespace-nowrap"
                        >
                          {bonusStatus === "submitting"
                            ? "One moment..."
                            : "Get the Free Chapter"}
                        </button>
                      </div>
                      {bonusStatus === "error" && bonusMessage ? (
                        <p className="mt-2 font-body text-xs font-medium text-[#dc2626]">
                          {bonusMessage}
                        </p>
                      ) : null}
                      <p className="mt-2 font-body text-xs text-[#6e6a62]">
                        Instant PDF ·{" "}
                        <Link
                          href="/bonus"
                          className="font-medium text-[#1d3557] hover:underline"
                        >
                          Preview bonus vault →
                        </Link>
                      </p>
                    </form>
                  ) : (
                    <div className="space-y-2.5 pt-1">
                      {bonusMessage ? (
                        <p className="font-body text-xs font-medium text-[#1d3557]">
                          {bonusMessage}
                        </p>
                      ) : null}
                      <div className="flex flex-wrap items-center gap-2.5">
                        <a
                          href={BOOK_META.samplePdfUrl}
                          download="The-Ray-Peat-Diet-Chapter-4-Coffee.pdf"
                          className="win-btn-navy h-10 px-4 font-body text-xs font-semibold sm:text-sm whitespace-nowrap"
                        >
                          Download Chapter 4 PDF ↓
                        </a>
                        <Link
                          href="/bonus"
                          className="win-btn h-10 px-4 font-body text-xs font-semibold sm:text-sm whitespace-nowrap"
                        >
                          Open Reader Bonus →
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setShowBookBanner(true)}
            className="win-btn px-3 py-1 text-xs font-medium"
          >
            Show Book &amp; Reader Bonus
          </button>
        </div>
      )}

      {/* 2. Ray Peat Encyclopedia Heading + Recessed Search + Category Folders */}
      <section aria-label="Ray Peat Encyclopedia">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="editorial-h1 text-[#141413]">Ray Peat Encyclopedia</h1>
            <p className="mt-1.5 font-body text-sm text-[#45433e] sm:text-base">
              Search foods, hormones, mechanisms, and interview transcripts across Ray Peat&apos;s
              published work.
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <label htmlFor="home-search" className="sr-only">
            Search Ray Peat articles, substances, recipes, or interviews
          </label>
          <input
            id="home-search"
            type="search"
            placeholder="Search Ray Peat articles, substances, recipes, or interviews..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="win-sunken h-11 min-w-0 flex-1 px-4 font-body text-sm text-[#141413] placeholder:text-[#6e6a62]"
          />
          <Link
            href="/ask"
            className="win-btn h-11 px-4 font-body text-sm font-medium shrink-0 whitespace-nowrap"
          >
            Ask Peat Mail →
          </Link>
        </div>

        {/* Search Results OR 4-Column 3D Archival Folder Grid */}
        {query ? (
          <div className="mt-8 space-y-10">
            <div className="flex items-center justify-between border-b border-[#d6d0c4] pb-3">
              <p className="font-body text-sm text-[#45433e]">
                Results for &ldquo;{searchQuery.trim()}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="win-btn px-3 py-1 text-xs font-medium"
              >
                Clear search
              </button>
            </div>

            <div>
              <h2 className="editorial-h2 text-[#141413]">Encyclopedia</h2>
              {matchingArticles.length === 0 ? (
                <p className="mt-3 font-body text-sm text-[#6e6a62]">
                  No matching encyclopedia articles.
                </p>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {matchingArticles.map((a) => (
                    <Link
                      key={a.slug}
                      href={`/wiki/${a.slug}`}
                      className="win-panel group block p-4 transition-colors hover:bg-[#f6f3eb]"
                    >
                      <div className="font-body text-xs text-[#6e6a62]">
                        {categoryLabel(categoryOf(a))}
                      </div>
                      <div className="mt-1 font-serif text-lg font-medium leading-6 text-[#141413] group-hover:text-[#1d3557] group-hover:underline group-hover:underline-offset-4">
                        {cleanTitleText(a.title)}
                      </div>
                      {a.tldr ? (
                        <p className="mt-1.5 line-clamp-2 font-body text-xs leading-5 text-[#45433e]">
                          {cleanTldrText(a.tldr)}
                        </p>
                      ) : null}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {matchingRecipes.length > 0 ? (
              <div>
                <div className="flex items-baseline justify-between">
                  <h2 className="editorial-h2 text-[#141413]">Recipes</h2>
                  <Link
                    href="/recipes"
                    className="font-body text-xs font-medium text-[#1d3557] hover:underline"
                  >
                    All recipes →
                  </Link>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {matchingRecipes.map((r) => (
                    <Link
                      key={r.id}
                      href={`/recipes/${r.id}`}
                      className="win-panel group block p-4 transition-colors hover:bg-[#f6f3eb]"
                    >
                      <div className="font-body text-xs text-[#6e6a62]">{r.meta}</div>
                      <div className="mt-1 font-serif text-lg font-medium leading-6 text-[#141413] group-hover:text-[#1d3557] group-hover:underline group-hover:underline-offset-4">
                        {r.title}
                      </div>
                      <p className="mt-1.5 line-clamp-2 font-body text-xs leading-5 text-[#45433e]">
                        {r.blurb}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}

            <div>
              <div className="flex items-baseline justify-between">
                <h2 className="editorial-h2 text-[#141413]">Interviews</h2>
                <Link
                  href="/podcasts"
                  className="font-body text-xs font-medium text-[#1d3557] hover:underline"
                >
                  Full transcript search →
                </Link>
              </div>
              {matchingEpisodes.length === 0 ? (
                <p className="mt-3 font-body text-sm text-[#6e6a62]">
                  No episode title matches. Use full transcript search in Interviews.
                </p>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
                  {matchingEpisodes.map((ep) => (
                    <Link
                      key={ep.slug}
                      href={`/episode/${ep.slug}`}
                      className="win-panel group block p-4 transition-colors hover:bg-[#f6f3eb]"
                    >
                      <div className="font-body text-xs text-[#6e6a62] tabular-nums">
                        {ep.show}
                        {formatEpisodeDate(ep.date) ? ` · ${formatEpisodeDate(ep.date)}` : ""}
                      </div>
                      <div className="mt-1 font-serif text-lg font-medium leading-6 text-[#141413] group-hover:text-[#1d3557] group-hover:underline group-hover:underline-offset-4">
                        {ep.title.replace(/\\+"/g, '"')}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {WIKI_CATEGORIES.map(({ key, label, desc }) => {
              const entries = topEntriesByCategory[key] || [];
              return (
                <div key={key} className="win-folder">
                  <Link href={`/wiki/category/${key}`} className="win-folder-tab">
                    <svg
                      width="13"
                      height="13"
                      viewBox="0 0 16 16"
                      fill="none"
                      aria-hidden="true"
                      className="shrink-0"
                    >
                      <path
                        d="M1.5 3.5C1.5 2.95 1.95 2.5 2.5 2.5H6.2L7.5 4H13.5C14.05 4 14.5 4.45 14.5 5V12.5C14.5 13.05 14.05 13.5 13.5 13.5H2.5C1.95 13.5 1.5 13.05 1.5 12.5V3.5Z"
                        fill="#e6bc3a"
                        stroke="#57534a"
                        strokeWidth="1.1"
                      />
                    </svg>
                    <span>{label}</span>
                  </Link>

                  <div className="win-folder-body flex flex-col justify-between p-4">
                    <div>
                      <p className="font-body text-xs leading-5 text-[#45433e]">{desc}</p>

                      {entries.length > 0 ? (
                        <ul className="mt-3 divide-y divide-[#ede8dc] border-t border-[#ede8dc]">
                          {entries.map((entry) => (
                            <li key={entry.slug}>
                              <Link
                                href={`/wiki/${entry.slug}`}
                                className="block py-1.5 font-body text-[13px] font-medium text-[#141413] hover:text-[#1d3557] hover:underline underline-offset-2"
                              >
                                {cleanTitleText(entry.title)}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="mt-3 border-t border-[#ede8dc] pt-2 font-body text-xs text-[#6e6a62]">
                          Browse {label.toLowerCase()}...
                        </div>
                      )}
                    </div>

                    <div className="mt-3 border-t border-[#e8e4da] pt-2.5">
                      <Link
                        href={`/wiki/category/${key}`}
                        className="font-body text-xs font-semibold text-[#1d3557] hover:underline underline-offset-2"
                      >
                        Open {label} →
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. Ray Peat Recipes & Reader Bonus */}
      {!query ? (
        <section aria-label="Ray Peat Recipes" className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="editorial-h2 text-[#141413]">Ray Peat Recipes</h2>
            <div className="flex flex-wrap items-center gap-5 font-body text-xs">
              <Link
                href="/bonus"
                className="font-semibold text-[#1d3557] underline underline-offset-4 hover:opacity-80"
              >
                Reader bonus →
              </Link>
              <Link
                href="/recipes"
                className="font-medium text-[#45433e] hover:text-[#141413] hover:underline underline-offset-4"
              >
                All recipes →
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {VERBATIM_STAPLES.map((staple) => (
              <Link
                key={staple.id}
                href={`/recipes/${staple.id}`}
                className="win-panel group flex flex-col justify-between p-4 transition-colors hover:bg-[#f6f3eb]"
              >
                <div>
                  <div className="font-body text-[11px] font-semibold uppercase tracking-wider text-[#6e6a62]">
                    Ray Peat · Quoted, with notes
                  </div>
                  <h3 className="mt-1 font-serif text-lg font-medium leading-6 text-[#141413] group-hover:text-[#1d3557] group-hover:underline group-hover:underline-offset-4">
                    {cleanEditorialText(staple.title)}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 font-body text-xs leading-5 text-[#45433e]">
                    {cleanEditorialText(staple.tldr)}
                  </p>
                </div>
                <div className="mt-3 pt-2 font-body text-xs font-medium text-[#1d3557]">
                  Read recipe →
                </div>
              </Link>
            ))}
          </div>

          <div className="win-panel !bg-[#f0ece2] flex flex-wrap items-center justify-between gap-4 p-4">
            <p className="font-body text-sm text-[#2c2b28]">
              <strong className="font-semibold text-[#141413]">
                Reader Bonus:
              </strong>{" "}
              {recipes.length} recipes and kitchen tips, open to everyone, plus the Chapter 4 Coffee
              PDF, free with your email.
            </p>
            <Link
              href="/bonus"
              className="win-btn-navy px-4 py-2 font-body text-xs font-semibold whitespace-nowrap"
            >
              Open Reader Bonus
            </Link>
          </div>
        </section>
      ) : null}

      {/* 4. Interviews Compact 3-Column Strip */}
      {!query && featuredEpisodes.length > 0 ? (
        <section aria-label="Interviews">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="editorial-h2 text-[#141413]">Interviews</h2>
            <Link
              href="/podcasts"
              className="font-body text-xs font-medium text-[#45433e] underline underline-offset-4 hover:text-[#141413]"
            >
              All interviews →
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {featuredEpisodes.map((episode) => {
              const isCurrentlyPlaying = currentEpisode?.slug === episode.slug && isPlaying;
              const parsedDate = formatEpisodeDate(episode.date);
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
                      href={`/episode/${episode.slug}`}
                      className="group mt-1.5 block"
                    >
                      <h3 className="font-serif text-lg font-medium leading-6 text-[#141413] group-hover:text-[#1d3557] group-hover:underline group-hover:underline-offset-4">
                        {episode.title.replace(/\\+"/g, '"')}
                      </h3>
                    </Link>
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
                      href={`/episode/${episode.slug}`}
                      className="win-btn px-2.5 py-1 text-xs text-[#45433e]"
                    >
                      Transcript
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}

export default function Home() {
  return (
    <EditorialShell>
      <Suspense
        fallback={
          <div className="w-full max-w-[1440px] px-5 py-10 sm:px-8 xl:px-10 font-body text-sm text-[#6e6a62]">
            Loading encyclopedia...
          </div>
        }
      >
        <HomeContent />
      </Suspense>
    </EditorialShell>
  );
}
