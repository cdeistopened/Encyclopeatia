"use client";

import { Suspense, use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { EditorialShell } from "@/components/EditorialShell";
import {
  WIKI_CATEGORIES,
  cleanTitleText,
  cleanTldrText,
  formatTopicLabel,
} from "@/lib/navData";

interface WikiArticleSummary {
  slug: string;
  title: string;
  category?: string;
  status?: string;
  mentions?: number;
  tldr?: string;
  confidence?: string;
  explored?: boolean;
  wordCount?: number;
}

function topCat(a: WikiArticleSummary): string {
  return a.slug.includes("/") ? a.slug.split("/")[0].toLowerCase() : "";
}

function subCat(a: WikiArticleSummary): string | null {
  const parts = a.slug.split("/");
  return parts.length >= 3 ? parts[1].toLowerCase() : null;
}

type SortKey = "alpha" | "depth";

function CategoryContent({ cat }: { cat: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlTopic = searchParams.get("topic");

  const meta =
    WIKI_CATEGORIES.find((c) => c.key === cat) ||
    WIKI_CATEGORIES[WIKI_CATEGORIES.length - 1];

  const [all, setAll] = useState<WikiArticleSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [sub, setSub] = useState<string | null>(urlTopic);
  const [filterText, setFilterText] = useState("");
  const [sort, setSort] = useState<SortKey>("alpha");

  useEffect(() => {
    setSub(urlTopic);
  }, [urlTopic, cat]);

  useEffect(() => {
    setFilterText("");
  }, [cat]);

  useEffect(() => {
    fetch("/api/wiki/index")
      .then((r) => r.json())
      .then((d) => {
        setAll(d.articles || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const inCat = useMemo(() => all.filter((a) => topCat(a) === cat), [all, cat]);

  const subs = useMemo(() => {
    const subCounts: Record<string, number> = {};
    for (const a of inCat) {
      const s = subCat(a);
      if (s) subCounts[s] = (subCounts[s] || 0) + 1;
    }
    return Object.entries(subCounts).sort((a, b) => a[0].localeCompare(b[0]));
  }, [inCat]);

  const rows = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return inCat
      .filter((a) => !sub || subCat(a) === sub)
      .filter(
        (a) =>
          !q ||
          a.title.toLowerCase().includes(q) ||
          (a.tldr && a.tldr.toLowerCase().includes(q))
      )
      .sort((a, b) => {
        if (sort === "depth") return (b.wordCount || 0) - (a.wordCount || 0);
        return a.title.localeCompare(b.title);
      });
  }, [inCat, sub, filterText, sort]);

  const selectTopic = (nextTopic: string | null) => {
    setSub(nextTopic);
    router.replace(
      nextTopic ? `/wiki/category/${cat}?topic=${encodeURIComponent(nextTopic)}` : `/wiki/category/${cat}`,
      { scroll: false }
    );
  };

  return (
    <div className="w-full max-w-[1440px] px-5 py-6 sm:px-8 sm:py-8 xl:px-10">
      {/* Breadcrumb & Heading */}
      <nav aria-label="Breadcrumb" className="font-body text-xs text-[#6e6a62]">
        <Link href="/" className="hover:text-[#141413] hover:underline">
          Ray Peat Encyclopedia
        </Link>
        <span className="mx-2">/</span>
        {sub ? (
          <>
            <button
              type="button"
              onClick={() => selectTopic(null)}
              className="cursor-pointer hover:text-[#141413] hover:underline"
            >
              {meta.label}
            </button>
            <span className="mx-2">/</span>
            <span className="font-medium text-[#141413]">{formatTopicLabel(sub)}</span>
          </>
        ) : (
          <span className="font-medium text-[#141413]">{meta.label}</span>
        )}
      </nav>

      <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="editorial-h1 text-[#141413]">
            {sub ? `${meta.label}: ${formatTopicLabel(sub)}` : meta.label}
          </h1>
          <p className="editorial-prose mt-1.5 text-sm sm:text-base">{meta.desc}</p>
        </div>
        <Link href="/ask" className="win-btn self-start px-3.5 py-2 text-xs font-medium lg:self-auto">
          Ask Peat Mail →
        </Link>
      </div>

      {/* Controls Bar */}
      <div className="win-panel !bg-[#f0ece2] mt-6 p-4 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label htmlFor="category-filter" className="sr-only">
            Filter entries in {meta.label}
          </label>
          <input
            id="category-filter"
            type="search"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder={`Filter ${meta.label.toLowerCase()}...`}
            className="win-sunken h-10 w-full px-3.5 font-body text-sm text-[#141413] placeholder:text-[#6e6a62] sm:max-w-sm"
          />

          <div className="flex shrink-0 items-center gap-2 font-body text-xs whitespace-nowrap">
            <span className="text-[#6e6a62]">Sort:</span>
            <button
              type="button"
              onClick={() => setSort("alpha")}
              className={
                sort === "alpha"
                  ? "win-btn-navy px-3 py-1.5 text-xs font-semibold"
                  : "win-btn px-3 py-1.5 text-xs"
              }
            >
              A-Z
            </button>
            <button
              type="button"
              onClick={() => setSort("depth")}
              className={
                sort === "depth"
                  ? "win-btn-navy px-3 py-1.5 text-xs font-semibold"
                  : "win-btn px-3 py-1.5 text-xs"
              }
            >
              Depth
            </button>
          </div>
        </div>

        {subs.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => selectTopic(null)}
              className={
                !sub
                  ? "win-btn-navy px-3 py-1 text-xs font-semibold"
                  : "win-btn px-3 py-1 text-xs"
              }
            >
              All topics
            </button>
            {subs.map(([s]) => (
              <button
                key={s}
                type="button"
                onClick={() => selectTopic(sub === s ? null : s)}
                className={
                  sub === s
                    ? "win-btn-navy px-3 py-1 text-xs font-semibold"
                    : "win-btn px-3 py-1 text-xs"
                }
              >
                {formatTopicLabel(s)}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* 3-Column Dense Directory */}
      <div className="mt-8">
        {loading ? (
          <p className="font-body text-sm text-[#6e6a62]">Loading entries...</p>
        ) : rows.length === 0 ? (
          <p className="font-body text-sm text-[#6e6a62]">No matching entries.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {rows.map((a) => {
              const topic = subCat(a);
              return (
                <Link
                  key={a.slug}
                  href={`/wiki/${a.slug}`}
                  className="win-panel group flex flex-col justify-between p-4 transition-colors hover:bg-[#f6f3eb]"
                >
                  <div>
                    {topic ? (
                      <div className="font-body text-[11px] font-semibold uppercase tracking-wider text-[#6e6a62]">
                        {formatTopicLabel(topic)}
                      </div>
                    ) : null}
                    <h2 className="mt-1 font-serif text-lg font-medium leading-6 text-[#141413] group-hover:text-[#1d3557] group-hover:underline group-hover:underline-offset-4">
                      {cleanTitleText(a.title)}
                    </h2>
                    {a.tldr ? (
                      <p className="mt-1.5 line-clamp-3 font-body text-xs leading-5 text-[#45433e]">
                        {cleanTldrText(a.tldr)}
                      </p>
                    ) : null}
                  </div>
                  <div className="mt-3 pt-1 font-body text-xs font-medium text-[#1d3557]">
                    Read entry →
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function CategoryPage({ params }: { params: Promise<{ cat: string }> }) {
  const { cat } = use(params);
  return (
    <EditorialShell>
      <Suspense
        fallback={
          <div className="w-full max-w-[1440px] px-5 py-12 sm:px-8 xl:px-10 font-body text-sm text-[#6e6a62]">
            Loading directory...
          </div>
        }
      >
        <CategoryContent cat={cat} />
      </Suspense>
    </EditorialShell>
  );
}
