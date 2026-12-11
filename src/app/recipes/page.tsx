"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { EditorialShell } from "@/components/EditorialShell";
import {
  CATEGORY_ORDER,
  RECIPE_COUNT,
  cleanEditorialText,
  featuredRecipeArticles,
  recipeCategories,
  recipeCategoryMeta,
  recipes,
  type RecipeCategory,
} from "@/lib/recipesData";

const TIER_FILTERS = [
  { key: "all", label: "All sources" },
  { key: "community", label: "Community" },
  { key: "source-index", label: "Recipe hubs" },
];

const PAGE_SIZE = 24;

function RecipesContent() {
  const router = useRouter();
  const params = useSearchParams();
  const activeCategory = params.get("category") as RecipeCategory | null;

  const [tier, setTier] = useState("all");
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(PAGE_SIZE);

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

  function setCategory(cat: RecipeCategory | null) {
    const next = new URLSearchParams(params.toString());
    if (cat) next.set("category", cat);
    else next.delete("category");
    const qs = next.toString();
    router.replace(qs ? `/recipes?${qs}` : "/recipes");
    setVisible(PAGE_SIZE);
  }

  return (
    <div className="w-full max-w-[1360px] px-5 py-6 sm:px-8 sm:py-10 xl:px-10">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="editorial-h1 text-[#141413]">Ray Peat Recipes</h1>
          <p className="editorial-lead mt-2">
            Kitchen staples Ray Peat described himself, plus {RECIPE_COUNT} recipes and kitchen tips
            from Ray Peat recipe sites and community posts. Where we know the cook or the source
            site, the recipe page names it.
          </p>
        </div>

        <Link
          href="/bonus"
          className="win-btn-gold self-start px-4 py-2 text-xs font-semibold sm:text-sm whitespace-nowrap lg:self-auto"
        >
          Free Bonus: Chapter 4 PDF →
        </Link>
      </div>

      {!activeCategory && !query && tier === "all" ? (
        <section className="mt-8">
          <div className="font-body text-xs font-semibold uppercase tracking-widest leading-4 text-[#6e6a62]">
            Ray Peat&apos;s Own Kitchen
          </div>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {featuredRecipeArticles.slice(0, 4).map((a) => (
              <Link
                key={a.id}
                href={`/recipes/${a.id}`}
                className="win-panel group flex flex-col justify-between p-4 transition-colors hover:bg-[#f6f3eb]"
              >
                <div>
                  <div className="font-body text-[11px] font-semibold uppercase tracking-wider text-[#6e6a62]">
                    {a.tier === "verbatim" ? "Ray Peat · Quoted, with notes" : "Community Variant"}
                  </div>
                  <h2 className="mt-1 font-serif text-lg font-medium leading-6 text-[#141413] group-hover:text-[#1d3557] group-hover:underline group-hover:underline-offset-4">
                    {cleanEditorialText(a.title)}
                  </h2>
                  <p className="mt-1.5 line-clamp-2 font-body text-xs leading-5 text-[#45433e]">
                    {cleanEditorialText(a.tldr)}
                  </p>
                </div>
                <div className="mt-3 pt-1 font-body text-xs font-medium text-[#1d3557]">
                  Read recipe →
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* Search & Filter Panel */}
      <div className="win-panel !bg-[#f0ece2] mt-8 p-4 space-y-3">
        <label htmlFor="wiki-recipes-search" className="sr-only">
          Search recipes
        </label>
        <input
          id="wiki-recipes-search"
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setVisible(PAGE_SIZE);
          }}
          placeholder="Search dishes, ingredients, or contributors..."
          className="win-sunken h-10 w-full px-3.5 font-body text-sm text-[#141413] placeholder:text-[#6e6a62]"
        />

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategory(null)}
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
                onClick={() => setCategory(active ? null : cat)}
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

      {/* 3-Column Dense Recipe Index */}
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
                      {recipe.contributor ? ` · ${cleanEditorialText(recipe.contributor)}` : ""}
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
    </div>
  );
}

export default function RecipesPage() {
  return (
    <EditorialShell>
      <Suspense
        fallback={
          <div className="w-full max-w-[1360px] px-5 py-12 sm:px-8 xl:px-10 font-body text-sm text-[#6e6a62]">
            Loading recipes...
          </div>
        }
      >
        <RecipesContent />
      </Suspense>
    </EditorialShell>
  );
}
