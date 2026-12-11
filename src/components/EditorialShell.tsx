"use client";

import { Suspense, useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ASK_EMAIL, PRIMARY_SOURCE_URL } from "@/lib/constants";
import {
  ALL_SHOWS,
  SUBSTANCE_SUBFOLDERS,
  WIKI_CATEGORIES,
  cleanTitleText,
} from "@/lib/navData";
import { CATEGORY_ORDER, recipeCategories } from "@/lib/recipesData";

const HEADER_NAV = [
  { href: "/", label: "Encyclopedia" },
  { href: "/recipes", label: "Recipes" },
  { href: "/podcasts", label: "Interviews" },
  { href: "/ask", label: "Ask Mail" },
];

interface SidebarWikiEntry {
  slug: string;
  title: string;
}

let cachedWikiEntries: SidebarWikiEntry[] | null = null;
let wikiFetchPromise: Promise<SidebarWikiEntry[]> | null = null;

function loadWikiEntries(): Promise<SidebarWikiEntry[]> {
  if (cachedWikiEntries) return Promise.resolve(cachedWikiEntries);
  if (!wikiFetchPromise) {
    wikiFetchPromise = fetch("/api/wiki/index")
      .then((r) => r.json())
      .then((d) => {
        const list: SidebarWikiEntry[] = (d.articles || []).map(
          (a: { slug: string; title: string }) => ({
            slug: a.slug,
            title: a.title,
          })
        );
        cachedWikiEntries = list;
        return list;
      })
      .catch(() => []);
  }
  return wikiFetchPromise;
}

function FolderIcon({ active }: { active?: boolean }) {
  return (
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
        fill={active ? "#e6bc3a" : "#e2d4a6"}
        stroke={active ? "#faf8f4" : "#57534a"}
        strokeWidth="1.1"
      />
    </svg>
  );
}

function BookIcon({ active }: { active?: boolean }) {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M2.5 2.5H7.2C8 2.5 8 3.2 8 3.2V13.2C8 13.2 7.5 12.5 6.8 12.5H2.5V2.5Z"
        fill={active ? "#faf8f4" : "#f0ece2"}
        stroke={active ? "#faf8f4" : "#57534a"}
        strokeWidth="1.1"
      />
      <path
        d="M13.5 2.5H8.8C8 2.5 8 3.2 8 3.2V13.2C8 13.2 8.5 12.5 9.2 12.5H13.5V2.5Z"
        fill={active ? "#e6bc3a" : "#e8e4da"}
        stroke={active ? "#faf8f4" : "#57534a"}
        strokeWidth="1.1"
      />
    </svg>
  );
}

function MailIcon({ active }: { active?: boolean }) {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="1.5"
        y="3.5"
        width="13"
        height="9"
        rx="0.5"
        fill={active ? "#faf8f4" : "#ffffff"}
        stroke={active ? "#faf8f4" : "#57534a"}
        strokeWidth="1.1"
      />
      <path
        d="M2 4L8 9L14 4"
        stroke={active ? "#1d3557" : "#57534a"}
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function KitchenIcon({ active }: { active?: boolean }) {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="3"
        y="2"
        width="10"
        height="12"
        rx="1"
        fill={active ? "#e6bc3a" : "#faf8f4"}
        stroke={active ? "#faf8f4" : "#57534a"}
        strokeWidth="1.1"
      />
      <path
        d="M5.5 5.5H10.5M5.5 8H10.5M5.5 10.5H8.5"
        stroke={active ? "#141413" : "#57534a"}
        strokeWidth="1.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

function BroadcastIcon({ active }: { active?: boolean }) {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="8" cy="8" r="2" fill={active ? "#e6bc3a" : "#1d3557"} />
      <path
        d="M4.8 4.8C3.9 5.7 3.4 6.8 3.4 8C3.4 9.2 3.9 10.3 4.8 11.2M11.2 4.8C12.1 5.7 12.6 6.8 12.6 8C12.6 9.2 12.1 10.3 11.2 11.2"
        stroke={active ? "#faf8f4" : "#57534a"}
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SubstanceCategoryLink({
  pathname,
  label,
  isExpanded,
  onExpand,
  onNavigate,
}: {
  pathname: string;
  label: string;
  isExpanded: boolean;
  onExpand: () => void;
  onNavigate?: () => void;
}) {
  const searchParams = useSearchParams();
  const hasTopic = pathname === "/wiki/category/substances" && Boolean(searchParams.get("topic"));
  const isRootActive = pathname === "/wiki/category/substances" && !hasTopic;
  const isBranchActive = pathname.startsWith("/wiki/substances/") || hasTopic;

  return (
    <Link
      href="/wiki/category/substances"
      onClick={() => {
        onExpand();
        onNavigate?.();
      }}
      className={
        isRootActive
          ? "flex min-w-0 flex-1 items-center gap-2 bg-[#1d3557] px-2 py-1 font-body text-[13px] font-medium text-[#faf8f4]"
          : isBranchActive
          ? "flex min-w-0 flex-1 items-center gap-2 px-2 py-1 font-body text-[13px] font-semibold text-[#1d3557] hover:bg-[#dad4c6]"
          : isExpanded
          ? "flex min-w-0 flex-1 items-center gap-2 px-2 py-1 font-body text-[13px] font-medium text-[#141413] hover:bg-[#dad4c6]"
          : "flex min-w-0 flex-1 items-center gap-2 px-2 py-1 font-body text-[13px] text-[#45433e] hover:bg-[#dad4c6] hover:text-[#141413]"
      }
    >
      <FolderIcon active={isRootActive} />
      <span className="truncate">{label}</span>
    </Link>
  );
}

function SubstanceSubfolderLinks({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  const searchParams = useSearchParams();
  const activeTopic = pathname === "/wiki/category/substances" ? searchParams.get("topic") : null;

  return (
    <div className="ml-4 border-l border-[#bfb9ab] pl-2 py-0.5 space-y-0.5">
      {SUBSTANCE_SUBFOLDERS.map((sub) => {
        const isActive = activeTopic === sub.key;
        return (
          <Link
            key={sub.key}
            href={`/wiki/category/substances?topic=${sub.key}`}
            onClick={onNavigate}
            className={
              isActive
                ? "block bg-[#1d3557] px-2 py-1 font-body text-xs font-medium text-[#faf8f4]"
                : "block px-2 py-1 font-body text-xs text-[#45433e] hover:bg-[#dad4c6] hover:text-[#141413]"
            }
          >
            {sub.label}
          </Link>
        );
      })}
    </div>
  );
}

function RecipeSection({
  pathname,
  onNavigate,
  expanded,
  onToggle,
}: {
  pathname: string;
  onNavigate?: () => void;
  expanded: boolean;
  onToggle: () => void;
}) {
  const searchParams = useSearchParams();
  const activeRecipeCat = pathname === "/recipes" ? searchParams.get("category") : null;
  const isRecipesRoot =
    (pathname === "/recipes" && !activeRecipeCat) || pathname.startsWith("/recipes/");

  return (
    <div className="space-y-0.5">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          aria-label={expanded ? "Collapse Recipes subfolders" : "Expand Recipes subfolders"}
          className="win-tree-toggle"
        >
          {expanded ? "-" : "+"}
        </button>

        <Link
          href="/recipes"
          onClick={onNavigate}
          className={
            isRecipesRoot
              ? "flex min-w-0 flex-1 items-center gap-2 bg-[#1d3557] px-2 py-1 font-body text-[13px] font-medium text-[#faf8f4]"
              : "flex min-w-0 flex-1 items-center gap-2 px-2 py-1 font-body text-[13px] font-medium text-[#2c2b28] hover:bg-[#dad4c6]"
          }
        >
          <KitchenIcon active={isRecipesRoot} />
          <span className="truncate">Ray Peat Recipes</span>
        </Link>
      </div>

      {expanded ? (
        <div className="ml-4 border-l border-[#bfb9ab] pl-2 pt-0.5 space-y-0.5">
          {CATEGORY_ORDER.map((catKey) => {
            const label = recipeCategories[catKey]?.label || catKey;
            const isActive = activeRecipeCat === catKey;
            return (
              <Link
                key={catKey}
                href={`/recipes?category=${catKey}`}
                onClick={onNavigate}
                className={
                  isActive
                    ? "block truncate bg-[#1d3557] px-2 py-1 font-body text-xs font-medium text-[#faf8f4]"
                    : "block truncate px-2 py-1 font-body text-xs text-[#45433e] hover:bg-[#dad4c6] hover:text-[#141413]"
                }
              >
                {label}
              </Link>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function SidebarShowsSection({
  pathname,
  onNavigate,
  expanded,
  onToggle,
}: {
  pathname: string;
  onNavigate?: () => void;
  expanded: boolean;
  onToggle: () => void;
}) {
  const searchParams = useSearchParams();
  const activeShow = pathname.startsWith("/podcasts") ? searchParams.get("show") : null;
  const allActive =
    (pathname === "/podcasts" && !activeShow) || pathname.startsWith("/episode");

  return (
    <div className="space-y-0.5">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          aria-label={expanded ? "Collapse Interviews shows" : "Expand Interviews shows"}
          className="win-tree-toggle"
        >
          {expanded ? "-" : "+"}
        </button>

        <Link
          href="/podcasts"
          onClick={onNavigate}
          className={
            allActive
              ? "flex min-w-0 flex-1 items-center gap-2 bg-[#1d3557] px-2 py-1 font-body text-[13px] font-medium text-[#faf8f4]"
              : "flex min-w-0 flex-1 items-center gap-2 px-2 py-1 font-body text-[13px] font-medium text-[#2c2b28] hover:bg-[#dad4c6]"
          }
        >
          <BroadcastIcon active={allActive} />
          <span className="truncate">All Interviews</span>
        </Link>
      </div>

      {expanded ? (
        <div className="ml-4 border-l border-[#bfb9ab] pl-2 pt-0.5 space-y-0.5">
          {ALL_SHOWS.map((show) => {
            const isActive = activeShow === show;
            return (
              <Link
                key={show}
                href={`/podcasts?show=${encodeURIComponent(show)}`}
                onClick={onNavigate}
                className={
                  isActive
                    ? "block truncate bg-[#1d3557] px-2 py-1 font-body text-xs font-medium text-[#faf8f4]"
                    : "block truncate px-2 py-1 font-body text-xs text-[#45433e] hover:bg-[#dad4c6] hover:text-[#141413]"
                }
              >
                {show}
              </Link>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function SidebarContent({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  const isHome = pathname === "/";
  const isBonus = pathname.startsWith("/bonus");
  const isAsk = pathname.startsWith("/ask");

  const activeWikiCat = pathname.startsWith("/wiki/category/")
    ? pathname.split("/")[3] || null
    : pathname.startsWith("/wiki/")
    ? pathname.split("/")[2] || null
    : null;

  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>(() =>
    activeWikiCat ? { [activeWikiCat]: true } : {}
  );
  const [recipesOpen, setRecipesOpen] = useState(true);
  const [interviewsOpen, setInterviewsOpen] = useState(true);
  const [wikiEntries, setWikiEntries] = useState<SidebarWikiEntry[]>(cachedWikiEntries || []);
  const [loadingEntries, setLoadingEntries] = useState(false);

  // Auto-expand active wiki category on navigation
  useEffect(() => {
    if (activeWikiCat) {
      setExpandedCats((prev) => (prev[activeWikiCat] ? prev : { ...prev, [activeWikiCat]: true }));
    }
  }, [activeWikiCat]);

  // Fetch cached wiki index when any non-substances wiki category is expanded
  const needsEntries = Object.entries(expandedCats).some(
    ([key, isOpen]) => isOpen && key !== "substances"
  );

  useEffect(() => {
    if (!needsEntries || wikiEntries.length > 0) return;
    setLoadingEntries(true);
    loadWikiEntries().then((list) => {
      setWikiEntries(list);
      setLoadingEntries(false);
    });
  }, [needsEntries, wikiEntries.length]);

  const toggleCat = (key: string) => {
    setExpandedCats((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const expandCat = (key: string) => {
    setExpandedCats((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const isCategoryActive = (key: string) =>
    pathname === `/wiki/category/${key}` || pathname.startsWith(`/wiki/${key}/`);

  const entriesForCategory = (catKey: string): SidebarWikiEntry[] => {
    return wikiEntries
      .filter((a) => a.slug.toLowerCase().startsWith(`${catKey}/`))
      .sort((a, b) => cleanTitleText(a.title).localeCompare(cleanTitleText(b.title)));
  };

  return (
    <div className="flex min-h-full flex-col p-3.5">
      <div className="space-y-5">
        {/* Section 1: Encyclopedia */}
        <div>
          <div className="px-1 pb-1.5 font-body text-[11px] font-semibold uppercase tracking-wider text-[#6e6a62]">
            Encyclopedia
          </div>
          <nav aria-label="Encyclopedia navigation" className="space-y-0.5">
            <Link
              href="/"
              onClick={onNavigate}
              className={
                isHome
                  ? "flex items-center gap-2 bg-[#1d3557] px-2 py-1.5 font-body text-[13px] font-medium text-[#faf8f4]"
                  : "flex items-center gap-2 px-2 py-1.5 font-body text-[13px] font-medium text-[#141413] hover:bg-[#dad4c6]"
              }
            >
              <BookIcon active={isHome} />
              <span>Ray Peat Encyclopedia</span>
            </Link>

            <div className="space-y-0.5 pt-0.5">
              {WIKI_CATEGORIES.map((cat) => {
                const isExpanded = !!expandedCats[cat.key];
                const isActive = isCategoryActive(cat.key);
                const catEntries = isExpanded && cat.key !== "substances"
                  ? entriesForCategory(cat.key)
                  : [];

                return (
                  <div key={cat.key} className="space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleCat(cat.key)}
                        aria-expanded={isExpanded}
                        aria-label={
                          isExpanded
                            ? `Collapse ${cat.label} folder`
                            : `Expand ${cat.label} folder`
                        }
                        className="win-tree-toggle"
                      >
                        {isExpanded ? "-" : "+"}
                      </button>

                      {cat.key === "substances" ? (
                        <Suspense
                          fallback={
                            <Link
                              href="/wiki/category/substances"
                              onClick={() => {
                                expandCat("substances");
                                onNavigate?.();
                              }}
                              className="flex min-w-0 flex-1 items-center gap-2 px-2 py-1 font-body text-[13px] text-[#45433e] hover:bg-[#dad4c6] hover:text-[#141413]"
                            >
                              <FolderIcon />
                              <span className="truncate">{cat.label}</span>
                            </Link>
                          }
                        >
                          <SubstanceCategoryLink
                            pathname={pathname}
                            label={cat.label}
                            isExpanded={isExpanded}
                            onExpand={() => expandCat("substances")}
                            onNavigate={onNavigate}
                          />
                        </Suspense>
                      ) : (
                        <Link
                          href={`/wiki/category/${cat.key}`}
                          onClick={() => {
                            expandCat(cat.key);
                            onNavigate?.();
                          }}
                          className={
                            isActive && pathname === `/wiki/category/${cat.key}`
                              ? "flex min-w-0 flex-1 items-center gap-2 bg-[#1d3557] px-2 py-1 font-body text-[13px] font-medium text-[#faf8f4]"
                              : isActive
                              ? "flex min-w-0 flex-1 items-center gap-2 px-2 py-1 font-body text-[13px] font-semibold text-[#1d3557] hover:bg-[#dad4c6]"
                              : "flex min-w-0 flex-1 items-center gap-2 px-2 py-1 font-body text-[13px] text-[#45433e] hover:bg-[#dad4c6] hover:text-[#141413]"
                          }
                        >
                          <FolderIcon active={isActive && pathname === `/wiki/category/${cat.key}`} />
                          <span className="truncate">{cat.label}</span>
                        </Link>
                      )}
                    </div>

                    {isExpanded ? (
                      cat.key === "substances" ? (
                        <Suspense
                          fallback={
                            <div className="ml-4 border-l border-[#bfb9ab] pl-2 py-0.5 font-body text-xs text-[#6e6a62]">
                              Loading topics...
                            </div>
                          }
                        >
                          <SubstanceSubfolderLinks pathname={pathname} onNavigate={onNavigate} />
                        </Suspense>
                      ) : (
                        <div className="ml-4 max-h-56 overflow-y-auto border-l border-[#bfb9ab] pl-2 py-0.5 space-y-0.5">
                          {loadingEntries && catEntries.length === 0 ? (
                            <div className="px-2 py-1 font-body text-xs text-[#6e6a62]">
                              Loading entries...
                            </div>
                          ) : catEntries.length === 0 ? (
                            <div className="px-2 py-1 font-body text-xs text-[#6e6a62]">
                              <Link
                                href={`/wiki/category/${cat.key}`}
                                onClick={onNavigate}
                                className="hover:underline"
                              >
                                View {cat.label} →
                              </Link>
                            </div>
                          ) : (
                            catEntries.map((entry) => {
                              const entryHref = `/wiki/${entry.slug}`;
                              const entryActive = pathname === entryHref;
                              return (
                                <Link
                                  key={entry.slug}
                                  href={entryHref}
                                  onClick={onNavigate}
                                  className={
                                    entryActive
                                      ? "block truncate bg-[#1d3557] px-2 py-0.5 font-body text-xs font-medium text-[#faf8f4]"
                                      : "block truncate px-2 py-0.5 font-body text-xs text-[#45433e] hover:bg-[#dad4c6] hover:text-[#141413]"
                                  }
                                >
                                  {cleanTitleText(entry.title)}
                                </Link>
                              );
                            })
                          )}
                        </div>
                      )
                    ) : null}
                  </div>
                );
              })}
            </div>
          </nav>
        </div>

        {/* Section 2: Recipes & Bonus */}
        <div>
          <div className="px-1 pb-1.5 font-body text-[11px] font-semibold uppercase tracking-wider text-[#6e6a62]">
            Recipes &amp; Bonus
          </div>
          <div className="space-y-1">
            <Suspense
              fallback={
                <Link
                  href="/recipes"
                  onClick={onNavigate}
                  className="flex items-center gap-2 px-2 py-1 font-body text-[13px] font-medium text-[#2c2b28] hover:bg-[#dad4c6]"
                >
                  <KitchenIcon />
                  <span>Ray Peat Recipes</span>
                </Link>
              }
            >
              <RecipeSection
                pathname={pathname}
                onNavigate={onNavigate}
                expanded={recipesOpen}
                onToggle={() => setRecipesOpen((v) => !v)}
              />
            </Suspense>

            <Link
              href="/bonus"
              onClick={onNavigate}
              className={
                isBonus
                  ? "flex items-center justify-between gap-2 bg-[#1d3557] px-2 py-1.5 font-body text-[13px] font-medium text-[#faf8f4]"
                  : "flex items-center justify-between gap-2 px-2 py-1.5 font-body text-[13px] font-medium text-[#2c2b28] hover:bg-[#dad4c6]"
              }
            >
              <span className="truncate">Reader Bonus</span>
              <span className="shrink-0 bg-[#e6bc3a] px-1.5 py-0.5 font-body text-[10px] font-bold uppercase tracking-wide text-[#141413]">
                Free
              </span>
            </Link>
          </div>
        </div>

        {/* Section 3: Ask Mail */}
        <div>
          <div className="px-1 pb-1.5 font-body text-[11px] font-semibold uppercase tracking-wider text-[#6e6a62]">
            Ask Mail
          </div>
          <Link
            href="/ask"
            onClick={onNavigate}
            className={
              isAsk
                ? "flex items-center gap-2 bg-[#1d3557] px-2 py-1.5 font-body text-[13px] font-medium text-[#faf8f4]"
                : "flex items-center gap-2 px-2 py-1.5 font-body text-[13px] font-medium text-[#2c2b28] hover:bg-[#dad4c6]"
            }
          >
            <MailIcon active={isAsk} />
            <div className="min-w-0">
              <div className="leading-tight">Ask Peat Mail</div>
              <div
                className={
                  isAsk
                    ? "truncate text-[11px] text-[#faf8f4]/75"
                    : "truncate text-[11px] text-[#6e6a62]"
                }
              >
                {ASK_EMAIL}
              </div>
            </div>
          </Link>
        </div>

        {/* Section 4: Interviews (All 13 Shows) */}
        <div>
          <div className="px-1 pb-1.5 font-body text-[11px] font-semibold uppercase tracking-wider text-[#6e6a62]">
            Interviews
          </div>
          <Suspense
            fallback={
              <Link
                href="/podcasts"
                onClick={onNavigate}
                className="flex items-center gap-2 px-2 py-1 font-body text-[13px] font-medium text-[#2c2b28] hover:bg-[#dad4c6]"
              >
                <BroadcastIcon />
                <span>All Interviews</span>
              </Link>
            }
          >
            <SidebarShowsSection
              pathname={pathname}
              onNavigate={onNavigate}
              expanded={interviewsOpen}
              onToggle={() => setInterviewsOpen((v) => !v)}
            />
          </Suspense>
        </div>
      </div>

      {/* Pinned Bottom Book Card */}
      <div className="mt-auto pt-5">
        <div className="win-panel p-2.5">
          <div className="flex items-start gap-2.5">
            <Link href="/book" onClick={onNavigate} className="w-11 shrink-0">
              <img
                src="/book/cover-front.jpg"
                alt="The Ray Peat Diet Book"
                className="aspect-[2/3] w-full object-cover shadow-sm"
              />
            </Link>
            <div className="min-w-0 flex-1">
              <div className="font-serif text-sm font-medium leading-tight text-[#141413]">
                The Ray Peat Diet
              </div>
              <div className="mt-1 space-y-1 font-body text-[11px] leading-4">
                <Link
                  href="/book"
                  onClick={onNavigate}
                  className="block font-semibold text-[#1d3557] hover:underline"
                >
                  Get the Book →
                </Link>
                <Link
                  href="/bonus"
                  onClick={onNavigate}
                  className="block text-[#45433e] hover:text-[#141413] hover:underline"
                >
                  Free Chapter + Recipes
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function EditorialShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [headerQuery, setHeaderQuery] = useState("");

  function isNavActive(href: string) {
    if (href === "/") {
      return pathname === "/" || pathname.startsWith("/wiki");
    }
    if (href === "/podcasts") {
      return pathname.startsWith("/podcasts") || pathname.startsWith("/episode");
    }
    if (href === "/recipes") {
      return pathname.startsWith("/recipes") || pathname.startsWith("/bonus");
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function handleHeaderSearch(e: FormEvent) {
    e.preventDefault();
    const q = headerQuery.trim();
    router.push(q ? `/?q=${encodeURIComponent(q)}` : "/");
    setSidebarOpen(false);
  }

  return (
    <div className="editorial-surface flex min-h-screen flex-col">
      {/* Full-Width Tactile Header Bar */}
      <header className="sticky top-0 z-40 h-14 w-full border-b border-[#8c8678] bg-[#e8e4da] shadow-[inset_0_1px_0_#ffffff]">
        <div className="flex h-full w-full items-center justify-between gap-2 px-3 sm:px-5">
          {/* Left: Mobile drawer toggle + Brand + Recessed Quick Search */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Toggle encyclopedia sidebar"
              className="win-btn px-2.5 py-1 text-xs font-medium lg:hidden"
            >
              {sidebarOpen ? "Close" : "Menu"}
            </button>

            <Link
              href="/"
              onClick={() => setSidebarOpen(false)}
              className="flex shrink-0 items-center gap-2 text-[#141413]"
            >
              <span className="hidden h-6 w-6 items-center justify-center bg-[#1d3557] font-serif text-xs font-semibold text-[#faf8f4] sm:inline-flex">
                RP
              </span>
              <span className="font-serif text-lg font-medium tracking-tight text-[#141413] sm:text-xl whitespace-nowrap">
                Ray Peat Wiki
              </span>
            </Link>

            <form
              onSubmit={handleHeaderSearch}
              className="ml-2 hidden items-center gap-1.5 md:flex"
            >
              <label htmlFor="topbar-search" className="sr-only">
                Search encyclopedia
              </label>
              <input
                id="topbar-search"
                type="search"
                value={headerQuery}
                onChange={(e) => setHeaderQuery(e.target.value)}
                placeholder="Search encyclopedia..."
                className="win-sunken h-8 w-48 px-2.5 font-body text-xs text-[#141413] placeholder:text-[#6e6a62] lg:w-56 xl:w-72"
              />
              <button
                type="submit"
                className="win-btn h-8 px-3 text-xs font-medium whitespace-nowrap"
              >
                Go
              </button>
            </form>
          </div>

          {/* Right: Inline Top Links + Prominent Upper-Right Book Button */}
          <div className="flex shrink-0 items-center gap-4 xl:gap-6">
            <nav aria-label="Primary" className="hidden items-center gap-5 xl:flex">
              {HEADER_NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={
                    isNavActive(item.href)
                      ? "font-body text-xs font-semibold text-[#1d3557] underline underline-offset-4"
                      : "font-body text-xs font-medium text-[#45433e] hover:text-[#141413]"
                  }
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <Link
              href="/book"
              onClick={() => setSidebarOpen(false)}
              className="win-btn-gold px-2.5 py-1.5 text-[11px] font-semibold sm:px-4 sm:py-1.5 sm:text-sm whitespace-nowrap"
            >
              The Ray Peat Diet Book
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#141413]/40"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-[#7d786c] bg-[#e8e4da] shadow-xl">
            <div className="win-titlebar shrink-0">
              <span>Ray Peat Encyclopedia</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close sidebar"
                className="win-ctrl"
              >
                ×
              </button>
            </div>
            <form
              onSubmit={handleHeaderSearch}
              className="flex shrink-0 items-center gap-1.5 border-b border-[#bfb9ab] bg-[#dad4c6] p-3"
            >
              <label htmlFor="mobile-drawer-search" className="sr-only">
                Search encyclopedia
              </label>
              <input
                id="mobile-drawer-search"
                type="search"
                value={headerQuery}
                onChange={(e) => setHeaderQuery(e.target.value)}
                placeholder="Search encyclopedia..."
                className="win-sunken h-9 min-w-0 flex-1 px-2.5 font-body text-xs text-[#141413] placeholder:text-[#6e6a62]"
              />
              <button
                type="submit"
                className="win-btn h-9 shrink-0 px-3 text-xs font-medium whitespace-nowrap"
              >
                Go
              </button>
            </form>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <SidebarContent
                pathname={pathname}
                onNavigate={() => setSidebarOpen(false)}
              />
            </div>
          </aside>
        </div>
      ) : null}

      {/* Full-Width Desktop Workspace: Persistent Left Sidebar + Full Main Pane */}
      <div className="flex min-h-[calc(100vh-3.5rem)] w-full flex-1">
        <aside className="hidden lg:flex lg:w-[256px] xl:w-[272px] shrink-0 flex-col border-r border-[#9e988a] bg-[#e8e4da] sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto">
          <SidebarContent pathname={pathname} />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col bg-[#faf8f4]">
          <main className="w-full flex-1">{children}</main>

          <footer className="mt-14 border-t border-[#d6d0c4] bg-[#f0ece2]/75 px-5 py-8 sm:px-8 xl:px-10">
            <div className="max-w-[1440px] space-y-4">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-body text-xs font-medium text-[#45433e]">
                <Link href="/" className="hover:text-[#141413]">
                  Ray Peat Encyclopedia
                </Link>
                <Link href="/book" className="hover:text-[#141413]">
                  The Ray Peat Diet Book
                </Link>
                <Link href="/bonus" className="hover:text-[#141413]">
                  Reader Bonus
                </Link>
                <Link href="/recipes" className="hover:text-[#141413]">
                  Recipes
                </Link>
                <Link href="/podcasts" className="hover:text-[#141413]">
                  Interviews
                </Link>
                <Link href="/ask" className="hover:text-[#141413]">
                  Ask Peat Mail
                </Link>
                <a
                  href={PRIMARY_SOURCE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[#141413]"
                >
                  RayPeat.com ↗
                </a>
                <a href={`mailto:${ASK_EMAIL}`} className="hover:text-[#141413]">
                  {ASK_EMAIL}
                </a>
              </div>

              <p className="max-w-[70ch] font-body text-xs leading-5 text-[#6e6a62]">
                Independent archive. Not affiliated with Raymond Peat (1936-2022) or his estate.
                Primary sources:{" "}
                <a
                  href={PRIMARY_SOURCE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="underline underline-offset-2 hover:text-[#141413]"
                >
                  RayPeat.com
                </a>
                . Not medical advice.
              </p>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
