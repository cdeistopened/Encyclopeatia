"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { EditorialShell } from "@/components/EditorialShell";
import { BOOK_META } from "@/data/book";
import {
  CATEGORY_ORDER,
  RECIPE_COUNT,
  cleanEditorialText,
  recipeArticles,
  recipeCategories,
  recipeCategoryMeta,
  recipes,
  type RecipeCategory,
} from "@/lib/recipesData";

const BONUS_UNLOCK_KEY = "rpw-bonus-unlocked";
const PAGE_SIZE = 24;

const TIER_FILTERS = [
  { key: "all", label: "All sources" },
  { key: "community", label: "Community built" },
  { key: "source-index", label: "Recipe hubs" },
];

const PEAT_OWN_RECIPES = recipeArticles
  .filter((a) => a.tier === "verbatim")
  .slice(0, 4);

const ARTIFACT_TABS = [
  {
    id: "coffee",
    label: "Ch. 4: Coffee",
    src: "/book/spread-coffee.jpg",
    alt: "Pages 90 and 91 of Chapter 4 Coffee",
    caption: "Chapter opening and “Three Hours for Breakfast”: how Peat brewed his coffee (pp. 90-91).",
  },
  {
    id: "mailbag",
    label: "Ray's Mailbag",
    src: "/book/spread-inside.jpg",
    alt: "Pages 96 and 97 showing Ray's Mailbag correspondence",
    caption: "Magnesium in instant and drip coffee, and the 30-to-50 cups story (pp. 96-97).",
  },
  {
    id: "cover",
    label: "Book Cover",
    src: "/book/cover-front.jpg",
    alt: "Front cover of The Elusive Quest for the Ray Peat Diet",
    caption: "The 348-page First Edition, with eleven “In the Kitchen” cards.",
  },
] as const;

const CHAPTER_4_TAKEAWAYS = [
  {
    title: "Three Hours for Breakfast",
    desc: "A couple of glasses of hot milk with strong coffee, maybe orange juice, then eggs later. He brewed with warm water first and boiling water only for the last half cup.",
  },
  {
    title: "Caffeine as Food, Not Speed",
    desc: "Why black coffee on an empty stomach drops blood sugar and raises adrenaline, and why he took it with food, milk or cream, and sugar.",
  },
  {
    title: "Instant vs. Drip Coffee",
    desc: "From Ray's Mailbag: dry instant coffee is close to 0.5% magnesium, and he thought it was on average just as good as brewed.",
  },
  {
    title: "Five or More Cups a Day",
    desc: "Peat's reading of the studies: people drinking five or more cups had the least liver disease and dementia. Also how coffee with meals limits iron absorption.",
  },
];

// What /api/ask searches: public/ask-data, built by scripts/build-corpus-index.mjs.
// Newsletters and articles are not in that index, so don't claim the 812-source archive.
function ArchiveNote() {
  return (
    <p className="mt-4 max-w-[60ch] font-body text-sm leading-6 text-[#45433e]">
      Have a question?{" "}
      <Link href="/ask" className="font-semibold text-[#1d3557] underline underline-offset-4">
        Ask Peat Mail
      </Link>{" "}
      searches 253 interview transcripts, 242 email topics, two of Peat&apos;s books and this wiki,
      then writes an AI answer with its sources listed.
    </p>
  );
}

function BonusContent() {
  const params = useSearchParams();
  const initialCat = params.get("category") as RecipeCategory | null;
  const forceLocked = params.get("preview") === "locked";

  const [unlocked, setUnlocked] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "done" | "error">("idle");
  const [feedback, setFeedback] = useState("");
  const [artifactTab, setArtifactTab] = useState<(typeof ARTIFACT_TABS)[number]["id"]>("coffee");

  const [activeCategory, setActiveCategory] = useState<RecipeCategory | null>(initialCat);
  const [tier, setTier] = useState("all");
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const emailInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setUnlocked(window.localStorage.getItem(BONUS_UNLOCK_KEY) === "1");
    }
    setHydrated(true);
  }, []);

  const categorySamples = useMemo(() => {
    return CATEGORY_ORDER.map((catKey) => {
      const catRecipes = recipes.filter((r) => r.category === catKey);
      return {
        key: catKey,
        label: recipeCategories[catKey]?.label || catKey,
        count: catRecipes.length,
        samples: catRecipes.slice(0, 3),
      };
    });
  }, []);

  const filtered = useMemo(() => {
    return recipes.filter((r) => {
      if (activeCategory && r.category !== activeCategory) return false;
      if (tier !== "all" && r.tier !== tier) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        if (
          !r.title.toLowerCase().includes(q) &&
          !r.blurb.toLowerCase().includes(q) &&
          !(r.contributor ?? "").toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [activeCategory, tier, query]);

  const page = filtered.slice(0, visible);
  const showLocked = !hydrated || !unlocked || forceLocked;
  const currentArtifact =
    ARTIFACT_TABS.find((t) => t.id === artifactTab) ?? ARTIFACT_TABS[0];

  function jumpToForm() {
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => {
      emailInputRef.current?.focus();
    }, 350);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || status === "submitting") return;
    setStatus("submitting");
    setFeedback("");
    try {
      const res = await fetch("/api/book/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          source: "qr-bonus-vault",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
      if (typeof window !== "undefined") {
        window.localStorage.setItem(BONUS_UNLOCK_KEY, "1");
      }
      setUnlocked(true);
      setStatus("done");
      // The API's own message is about the book launch list, which is wrong for
      // someone who scanned the code inside the book. This page says its own.
    } catch (err) {
      setFeedback(
        err instanceof Error ? cleanEditorialText(err.message) : "Something went wrong. Please try again."
      );
      setStatus("error");
    }
  }

  return (
    <div className="w-full max-w-[1360px] px-5 py-6 sm:px-8 sm:py-8 xl:px-10">
      {showLocked ? (
        <div className="space-y-10">
          {/* 1. Hero: what is here, and the email form for the PDF */}
          <section aria-label="Free Reader Kit">
            <div className="win-window overflow-hidden">
              <div className="win-titlebar">
                <span className="truncate">
                  Free Reader Kit · Recipes + Chapter 4 Print PDF
                </span>
                <span className="shrink-0 text-[11px] font-medium text-[#f7dc7a]">
                  Instant Access
                </span>
              </div>

              <div className="bg-[#faf8f4] p-5 sm:p-8">
                <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                  {/* Left: pitch and email form */}
                  <div className="lg:col-span-7">
                    <h1 className="editorial-h1 text-[#141413]">
                      {RECIPE_COUNT} Peat-Style Recipes and Tips + Free Chapter 4 Print PDF.
                    </h1>

                    <p className="mt-3 max-w-[60ch] font-body text-sm leading-6 text-[#45433e] sm:text-base">
                      The recipes are open to everyone: short write-ups from Ray Peat recipe sites and
                      community posts, in {CATEGORY_ORDER.length} kitchen categories. Enter your email
                      for the full 15-page Coffee chapter from the print edition, free.
                    </p>

                    <form onSubmit={handleSubmit} className="mt-5">
                      <div className="flex flex-col gap-2.5 sm:flex-row">
                        <label htmlFor="bonus-email-input" className="sr-only">
                          Email address
                        </label>
                        <input
                          ref={emailInputRef}
                          id="bonus-email-input"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@email.com"
                          className="win-sunken h-11 w-full min-w-0 sm:flex-1 px-4 font-body text-sm text-[#141413] placeholder:text-[#6e6a62]"
                        />
                        <button
                          type="submit"
                          disabled={status === "submitting"}
                          className="win-btn-gold h-11 px-5 font-body text-sm font-semibold sm:whitespace-nowrap"
                        >
                          {status === "submitting" ? "One moment..." : "Get the Chapter 4 PDF"}
                        </button>
                      </div>
                      <p className="mt-2 font-body text-xs text-[#6e6a62]">
                        The PDF downloads from this page. We may also email you news about the book.
                      </p>
                      {status === "error" && feedback ? (
                        <p className="mt-2 font-body text-xs font-medium text-[#dc2626]">
                          {feedback}
                        </p>
                      ) : null}
                    </form>

                    <div className="mt-6 flex flex-wrap gap-2">
                      <span className="win-panel !bg-[#f0ece2] px-3 py-1.5 font-body text-xs font-medium text-[#141413]">
                        ✓ {RECIPE_COUNT} Recipes and Tips
                      </span>
                      <span className="win-panel !bg-[#f0ece2] px-3 py-1.5 font-body text-xs font-medium text-[#141413]">
                        ✓ Chapter 4: Coffee Print PDF
                      </span>
                    </div>

                    <ArchiveNote />
                  </div>

                  {/* Right: Interactive 3-Tab Real Artifact Preview */}
                  <div className="lg:col-span-5">
                    <div className="win-sunken-warm p-3.5">
                      <div className="flex flex-wrap gap-1.5 pb-3">
                        {ARTIFACT_TABS.map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setArtifactTab(tab.id)}
                            className={
                              artifactTab === tab.id
                                ? "win-btn-navy px-2.5 py-1 text-xs font-semibold"
                                : "win-btn px-2.5 py-1 text-xs"
                            }
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      <div className="flex justify-center bg-[#f0ece2] p-2">
                        <img
                          src={currentArtifact.src}
                          alt={currentArtifact.alt}
                          className={
                            artifactTab === "cover"
                              ? "aspect-[2/3] h-56 w-auto object-cover shadow-md"
                              : "h-56 w-full object-contain shadow-sm"
                          }
                        />
                      </div>

                      <p className="mt-2.5 font-body text-xs leading-5 text-[#45433e]">
                        {currentArtifact.caption}
                      </p>

                      <blockquote className="mt-2.5 border-l-2 border-[#1d3557] pl-3 font-serif text-sm italic leading-5 text-[#141413]">
                        &ldquo;But a lot of people are thinking of caffeine as a legal version of
                        crack cocaine. It shouldn&rsquo;t be used as speed; it should be used as a
                        food.&rdquo;
                        <footer className="mt-0.5 font-body text-[11px] not-italic text-[#6e6a62]">
                          Ray Peat, Ask the Herb Doctor, Aug. 21, 2015 · Chapter 4, p. 90
                        </footer>
                      </blockquote>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 2. Sample dishes from each recipe category */}
          <section aria-label="Peek inside the recipes">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <h2 className="editorial-h2 text-[#141413]">
                  Peek Inside the Recipes
                </h2>
                <p className="mt-1 font-body text-sm text-[#45433e]">
                  Most are a one- or two-sentence summary, not a full recipe. Where we know the cook
                  or the source site, the recipe page names it.
                </p>
              </div>
              <Link
                href="/recipes"
                className="font-body text-xs font-semibold text-[#1d3557] underline underline-offset-4 hover:opacity-80"
              >
                See all {RECIPE_COUNT} →
              </Link>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {categorySamples.map((cat) => (
                <div key={cat.key} className="win-folder">
                  <Link href={`/recipes?category=${cat.key}`} className="win-folder-tab">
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
                    <span className="tabular-nums">
                      {cat.label} · {cat.count}
                    </span>
                  </Link>

                  <div className="win-folder-body flex flex-col justify-between p-4">
                    <ul className="divide-y divide-[#ede8dc]">
                      {cat.samples.map((dish) => (
                        <li
                          key={dish.id}
                          className="py-1.5 font-body text-[13px] font-medium leading-5 text-[#141413]"
                        >
                          {cleanEditorialText(dish.title)}
                        </li>
                      ))}
                    </ul>

                    <div className="mt-3 border-t border-[#e8e4da] pt-2.5">
                      <Link
                        href={`/recipes?category=${cat.key}`}
                        className="font-body text-xs font-semibold text-[#1d3557] hover:underline"
                      >
                        See all {cat.count} →
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 3. Inside Chapter 4: Coffee (four highlights, in our words) */}
          <section aria-label="Inside Chapter 4 Coffee">
            <h2 className="editorial-h2 text-[#141413]">
              Inside Chapter 4: Coffee (Free Print PDF)
            </h2>
            <p className="mt-1 font-body text-sm text-[#45433e]">
              The full chapter as printed in the 6 × 9 First Edition, with its numbered source notes
              and a letter from Ray&apos;s Mailbag.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              {CHAPTER_4_TAKEAWAYS.map((item) => (
                <div key={item.title} className="win-panel p-4">
                  <h3 className="font-serif text-lg font-medium leading-6 text-[#141413]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 font-body text-sm leading-6 text-[#45433e]">{item.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 4. Four Recipes From Peat Himself */}
          <section aria-label="Four recipes from Peat himself">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <h2 className="editorial-h2 text-[#141413]">
                  Four Recipes From Peat Himself
                </h2>
                <p className="mt-1 font-body text-sm text-[#45433e]">
                  What he said in a 2020 interview, quoted, with our notes around it.
                </p>
              </div>
              <Link
                href="/recipes"
                className="font-body text-xs font-semibold text-[#1d3557] hover:underline"
              >
                Open Recipes section →
              </Link>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {PEAT_OWN_RECIPES.map((item) => (
                <Link
                  key={item.id}
                  href={`/recipes/${item.id}`}
                  className="win-panel group flex flex-col justify-between p-4 transition-colors hover:bg-[#f6f3eb]"
                >
                  <div>
                    <div className="font-body text-[11px] font-semibold uppercase tracking-wider text-[#6e6a62]">
                      Ray Peat · Quoted, with notes
                    </div>
                    <h3 className="mt-1 font-serif text-lg font-medium leading-6 text-[#141413] group-hover:text-[#1d3557] group-hover:underline group-hover:underline-offset-4">
                      {cleanEditorialText(item.title)}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 font-body text-xs leading-5 text-[#45433e]">
                      {cleanEditorialText(item.tldr)}
                    </p>
                  </div>
                  <div className="mt-3 pt-1 font-body text-xs font-medium text-[#1d3557]">
                    Read recipe →
                  </div>
                </Link>
              ))}
            </div>

            {/* Bottom bridge to the print book or the PDF form */}
            <div className="win-panel !bg-[#f0ece2] mt-8 flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <div className="font-serif text-lg font-medium text-[#141413]">
                  Don&apos;t have the book yet?
                </div>
                <p className="font-body text-sm text-[#45433e]">
                  348 pages: thirteen chapters in Ray Peat&apos;s own words, with eleven &ldquo;In the
                  Kitchen&rdquo; cards and 346 source notes.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={jumpToForm}
                  className="win-btn-navy px-4 py-2 text-xs font-semibold sm:text-sm"
                >
                  Get the Free PDF ↑
                </button>
                <Link
                  href="/book"
                  className="win-btn-gold px-4 py-2 text-xs font-semibold sm:text-sm"
                >
                  View The Ray Peat Diet Book →
                </Link>
              </div>
            </div>
          </section>
        </div>
      ) : (
        <div className="space-y-8">
          {/* After the email form: PDF download and the full recipe list */}
          <div className="win-window overflow-hidden">
            <div className="win-titlebar">
              <span>Reader Companion</span>
              <span className="text-[11px] font-medium text-[#f7dc7a]">Recipes + PDF</span>
            </div>
            <div className="bg-[#faf8f4] p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
                <div className="min-w-0 flex-1">
                  <h1 className="editorial-h1 text-[#141413]">Your Chapter 4 PDF Is Ready</h1>
                  <p className="mt-1.5 max-w-[60ch] font-body text-sm text-[#45433e]">
                    Download the Coffee chapter here. All {RECIPE_COUNT} recipes and tips are below.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <a
                      href={BOOK_META.samplePdfUrl}
                      download="The-Ray-Peat-Diet-Chapter-4-Coffee.pdf"
                      className="win-btn-gold h-10 px-4 font-body text-xs font-semibold sm:text-sm whitespace-nowrap"
                    >
                      Download Chapter 4 PDF ↓
                    </a>
                    <Link
                      href="/ask"
                      className="win-btn-navy h-10 px-4 font-body text-xs font-semibold sm:text-sm whitespace-nowrap"
                    >
                      Open Ask Peat Mail →
                    </Link>
                    <Link
                      href="/book"
                      className="win-btn h-10 px-4 font-body text-xs font-medium whitespace-nowrap"
                    >
                      About the Book
                    </Link>
                  </div>
                  <ArchiveNote />
                </div>

                <a
                  href={BOOK_META.samplePdfUrl}
                  download="The-Ray-Peat-Diet-Chapter-4-Coffee.pdf"
                  className="hidden md:block w-48 shrink-0 win-sunken-warm p-2 hover:bg-[#e8e4da] transition-colors"
                >
                  <img
                    src="/book/spread-coffee.jpg"
                    alt="Chapter 4 Coffee PDF spread"
                    className="w-full object-contain shadow-sm"
                  />
                  <div className="mt-1.5 text-center font-body text-[11px] font-medium text-[#1d3557]">
                    Ch. 4: Coffee PDF ↓
                  </div>
                </a>
              </div>
            </div>
          </div>

          {/* Search & Category Controls */}
          <section>
            <div className="win-panel !bg-[#f0ece2] p-4 space-y-3">
              <label htmlFor="bonus-recipe-search" className="sr-only">
                Search recipes
              </label>
              <input
                id="bonus-recipe-search"
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setVisible(PAGE_SIZE);
                }}
                placeholder="Search pizza, custard, gelatin, liver, ice cream..."
                className="win-sunken h-10 w-full px-3.5 font-body text-sm text-[#141413] placeholder:text-[#6e6a62]"
              />

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory(null);
                    setVisible(PAGE_SIZE);
                  }}
                  className={
                    !activeCategory
                      ? "win-btn-navy px-3 py-1 text-xs font-semibold"
                      : "win-btn px-3 py-1 text-xs"
                  }
                >
                  All
                </button>
                {CATEGORY_ORDER.map((cat) => {
                  const meta = recipeCategories[cat];
                  const active = activeCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setActiveCategory(active ? null : cat);
                        setVisible(PAGE_SIZE);
                      }}
                      className={
                        active
                          ? "win-btn-navy px-3 py-1 text-xs font-semibold"
                          : "win-btn px-3 py-1 text-xs"
                      }
                    >
                      {meta.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1 font-body text-xs text-[#6e6a62]">
                <span>Filter:</span>
                {TIER_FILTERS.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => {
                      setTier(t.key);
                      setVisible(PAGE_SIZE);
                    }}
                    className={
                      tier === t.key
                        ? "win-btn-navy px-2.5 py-1 text-xs font-semibold"
                        : "win-btn px-2.5 py-1 text-xs"
                    }
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6">
              {page.length === 0 ? (
                <p className="py-10 font-body text-sm text-[#45433e]">
                  No recipes match that search.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {page.map((recipe) => {
                    const meta = recipeCategoryMeta(recipe.category);
                    return (
                      <Link
                        key={recipe.id}
                        href={`/recipes/${recipe.id}`}
                        className="win-panel group flex flex-col justify-between p-4 transition-colors hover:bg-[#f6f3eb]"
                      >
                        <div>
                          <div className="font-body text-xs leading-4 text-[#6e6a62]">
                            {meta.label}
                            {recipe.contributor
                              ? ` · ${cleanEditorialText(recipe.contributor)}`
                              : ""}
                          </div>
                          <h3 className="mt-1 font-serif text-lg font-medium leading-6 text-[#141413] group-hover:text-[#1d3557] group-hover:underline group-hover:underline-offset-4">
                            {cleanEditorialText(recipe.title)}
                          </h3>
                          <p className="mt-1.5 line-clamp-2 font-body text-xs leading-5 text-[#45433e]">
                            {cleanEditorialText(recipe.blurb)}
                          </p>
                        </div>
                        <div className="mt-3 pt-1 font-body text-xs font-medium text-[#1d3557]">
                          Open recipe →
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}

              {visible < filtered.length ? (
                <div className="mt-8 text-center">
                  <button
                    type="button"
                    onClick={() => setVisible((v) => v + PAGE_SIZE)}
                    className="win-btn px-6 py-2.5 font-body text-sm font-medium"
                  >
                    Show more
                  </button>
                </div>
              ) : null}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default function BonusPage() {
  return (
    <EditorialShell>
      <Suspense
        fallback={
          <div className="w-full max-w-[1360px] px-5 py-12 sm:px-8 xl:px-10 font-body text-sm text-[#6e6a62]">
            Loading companion bonus...
          </div>
        }
      >
        <BonusContent />
      </Suspense>
    </EditorialShell>
  );
}
