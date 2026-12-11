import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EditorialShell } from "@/components/EditorialShell";
import { EditorialMarkdown } from "@/components/EditorialMarkdown";
import {
  RECIPE_COUNT,
  cleanEditorialText,
  findRecipeArticleFor,
  findRecipeOrArticleById,
  recipeCategoryMeta,
} from "@/lib/recipesData";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const found = findRecipeOrArticleById(id);

  if (!found) {
    return {
      title: "Recipe Not Found",
    };
  }

  const title = cleanEditorialText(found.item.title);
  const rawDesc = found.kind === "article" ? found.item.tldr : found.item.blurb;
  const cleaned = cleanEditorialText(rawDesc).trim();
  const description =
    cleaned.length <= 160 ? cleaned : cleaned.slice(0, 157).replace(/\s+\S*$/, "") + "...";
  const canonicalPath = `/recipes/${found.item.id}`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: "article",
      title,
      description,
      url: `https://raypeat.wiki${canonicalPath}`,
      images: ["/book/cover-front.jpg"],
    },
  };
}

export default async function RecipeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const found = findRecipeOrArticleById(id);

  if (!found) {
    notFound();
  }

  if (found.kind === "article") {
    const a = found.item;
    const catLabel = a.category ? recipeCategoryMeta(a.category).label : "Kitchen Reference";
    return (
      <EditorialShell>
        <article className="w-full max-w-[1320px] px-5 py-6 sm:px-8 sm:py-8 xl:px-10">
          <div className="flex flex-col gap-8 xl:flex-row xl:items-start xl:gap-10">
            <div className="min-w-0 flex-1 max-w-[74ch]">
              <Link
                href="/recipes"
                className="font-body text-xs text-[#6e6a62] hover:text-[#141413] hover:underline"
              >
                ← Ray Peat Recipes
              </Link>

              <div className="mt-5 font-body text-xs font-semibold uppercase tracking-widest leading-4 text-[#6e6a62]">
                {a.tier === "verbatim" ? "Ray Peat · Quoted, with notes" : catLabel}
              </div>

              <h1 className="editorial-h1 mt-2.5 text-[#141413]">
                {cleanEditorialText(a.title)}
              </h1>

              {a.tldr ? (
                <div className="win-panel !bg-[#f0ece2] mt-4 p-4 font-serif text-lg italic leading-7 text-[#2c2b28]">
                  {cleanEditorialText(a.tldr)}
                </div>
              ) : null}

              <div className="mt-8">
                <EditorialMarkdown>{a.body}</EditorialMarkdown>
              </div>
            </div>

            <aside className="w-full shrink-0 xl:sticky xl:top-20 xl:w-64 space-y-4">
              <div className="win-panel !bg-[#f0ece2] p-4 space-y-2.5 font-body text-xs text-[#45433e]">
                <div className="font-semibold uppercase tracking-wider text-[#6e6a62]">
                  Companion Book &amp; Bonus
                </div>
                <p>
                  Browse {RECIPE_COUNT} recipes and kitchen tips, and get the Chapter 4 Coffee PDF
                  free with your email.
                </p>
                <div className="space-y-1.5 pt-1">
                  <Link href="/bonus" className="win-btn-gold w-full px-3 py-1.5 text-xs font-semibold">
                    Open Reader Bonus →
                  </Link>
                  <Link href="/book" className="win-btn w-full px-3 py-1.5 text-xs font-medium">
                    The Ray Peat Diet Book
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </article>
      </EditorialShell>
    );
  }

  const r = found.item;
  const meta = recipeCategoryMeta(r.category);
  const parentArticle = findRecipeArticleFor(r.parentPage);

  return (
    <EditorialShell>
      <article className="w-full max-w-[1320px] px-5 py-6 sm:px-8 sm:py-8 xl:px-10">
        <div className="max-w-[74ch]">
          <Link
            href="/recipes"
            className="font-body text-xs text-[#6e6a62] hover:text-[#141413] hover:underline"
          >
            ← Ray Peat Recipes
          </Link>

          <div className="mt-5 font-body text-xs font-semibold uppercase tracking-widest leading-4 text-[#6e6a62]">
            {meta.label}
            {r.sourceHub ? ` · ${cleanEditorialText(r.sourceHub)}` : ""}
          </div>

          <h1 className="editorial-h1 mt-2.5 text-[#141413]">
            {cleanEditorialText(r.title)}
          </h1>

          <div className="win-panel !bg-[#f0ece2] mt-6 p-6">
            <p className="font-body text-base leading-6 text-[#141413]">
              {cleanEditorialText(r.blurb)}
            </p>
          </div>

          <div className="mt-6 space-y-2.5 font-body text-sm leading-6 text-[#45433e]">
            {r.contributor ? (
              <p>
                <span className="text-[#6e6a62]">Recipe by </span>
                {r.contributorUrl ? (
                  <a
                    href={r.contributorUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[#1d3557] underline underline-offset-4"
                  >
                    {cleanEditorialText(r.contributor)} ↗
                  </a>
                ) : (
                  <strong className="font-medium text-[#141413]">
                    {cleanEditorialText(r.contributor)}
                  </strong>
                )}
              </p>
            ) : null}

            {r.sourceUrl ? (
              <p>
                <span className="text-[#6e6a62]">Original source: </span>
                <a
                  href={r.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-[#1d3557] underline underline-offset-4"
                >
                  {r.sourceHub ? cleanEditorialText(r.sourceHub) : "View original post"} ↗
                </a>
              </p>
            ) : null}

            <p className="text-xs leading-5 text-[#6e6a62]">
              Community-sourced kitchen adaptation (not Ray Peat&apos;s own clinical teaching).
            </p>
          </div>

          {parentArticle ? (
            <div className="mt-6">
              <Link
                href={`/recipes/${parentArticle.id}`}
                className="win-btn-navy px-5 py-2.5 text-sm font-semibold"
              >
                Read the full &ldquo;{cleanEditorialText(parentArticle.title)}&rdquo; guide →
              </Link>
            </div>
          ) : null}
        </div>
      </article>
    </EditorialShell>
  );
}
