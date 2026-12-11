import recipesRaw from "@/data/recipes/recipes.json";
import articlesRaw from "@/data/recipes/articles.json";
import categoriesRaw from "@/data/recipes/categories.json";
import creatorsRaw from "@/data/recipes/creators.json";

export type RecipeCategory =
  | "breakfast"
  | "desserts"
  | "ice-cream"
  | "mains"
  | "pizza-pasta-bread"
  | "snacks-drinks"
  | "technique"
  | "diet-variants"
  | "directory";

export type RecipeTier = "verbatim" | "community" | "source-index" | "diet-variant" | "directory";

export interface RecipeCard {
  id: string;
  title: string;
  blurb: string;
  category: RecipeCategory;
  tier: RecipeTier;
  contributor?: string;
  contributorUrl?: string;
  sourceHub?: string;
  sourceUrl?: string;
  parentPage: string;
}

export interface RecipeWikiLink {
  label: string;
  slug: string;
  href: string;
}

export interface RecipeArticle {
  id: string;
  title: string;
  tldr: string;
  category: RecipeCategory | null;
  tier: RecipeTier;
  body: string;
  wikiLinks: RecipeWikiLink[];
}

export interface RecipeCategoryMeta {
  label: string;
  accent: string;
}

// Recipe ids become page addresses, so strip accents (crème-brûlée -> creme-brulee).
// Next.js hands accented addresses to the page still percent-encoded, which 404s.
function plainId(id: string): string {
  return id.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

// The same recipe was collected twice: once as a community summary and once from a
// recipe site, or from two sites. Checked by hand on title, ingredients and method,
// 2026-12-10. The fuller entry is kept and takes over the cook's name.
// [entry to drop, entry to keep, category to use if the kept entry's is worse]
const SAME_RECIPE: [string, string, RecipeCategory?][] = [
  ["breakfast-pancakes-and-drinks--buttermilk-masa-pancakes", "sources-recipeats-full-index--buttermilk-masa-pancakes"],
  ["breakfast-pancakes-and-drinks--danny-roddy-s-oat-bran-milk-powder-pancakes", "sources-recipeats-full-index--danny-roddy-oat-bran-milk-powder-pancakes"],
  ["breakfast-pancakes-and-drinks--the-milkshake-that-peated-the-world", "sources-recipeats-full-index--the-milkshake-that-peated-the-world"],
  ["community-ice-cream-variants--peat-pillman-s-version", "sources-recipeats-full-index--peat-pillman-ice-cream", "ice-cream"],
  ["mains-and-liver-prep--sweet-sour-danny-roddy-feet", "sources-recipeats-full-index--sweet-sour-danny-roddy-feet"],
  ["mains-and-liver-prep--thermobolic-meal", "sources-recipeats-full-index--thermobolic-meal"],
  ["snacks-and-drinks--cafe-con-leche", "sources-recipeats-full-index--ray-peat-inspired-cafe-con-leche"],
  ["snacks-and-drinks--nature-s-gatorade", "sources-recipeats-full-index--nature-s-gatorade"],
  ["snacks-and-drinks--retard-strength-cold-brew", "sources-recipeats-full-index--retard-strength-cold-brew"],
  ["snacks-and-drinks--raw-egg-sterilization-step", "technique-and-life-hacks--raw-egg-sterilization"],
  ["sources-recipeats-full-index--chicken-fricassee", "sources-contra-diet-full-index--chicken-fricassee"],
  ["sources-recipeats-full-index--french-toast", "sources-contra-diet-full-index--french-toast", "breakfast"],
  ["sources-recipeats-full-index--new-england-clam-chowder", "sources-contra-diet-full-index--new-england-clam-chowder"],
  ["sources-recipeats-full-index--oyster-stew", "sources-contra-diet-full-index--oyster-stew"],
  ["sources-recipeats-full-index--ray-peat-s-orange-julius", "sources-contra-diet-full-index--orange-julius"],
];
const KEPT_ID = new Map(SAME_RECIPE.map(([drop, keep]) => [drop, keep]));

function buildRecipes(raw: RecipeCard[]): RecipeCard[] {
  const all = new Map(raw.map((r) => [plainId(r.id), { ...r, id: plainId(r.id) }]));
  for (const [dropId, keepId, category] of SAME_RECIPE) {
    const drop = all.get(dropId);
    const keep = all.get(keepId);
    if (!drop || !keep) continue;
    if (!keep.contributor && drop.contributor) {
      keep.contributor = drop.contributor;
      keep.contributorUrl = drop.contributorUrl;
    }
    if (category) keep.category = category;
    all.delete(dropId);
  }
  return [...all.values()];
}

export const recipes = buildRecipes(recipesRaw as RecipeCard[]);
/** Recipes and kitchen tips on the site. Use this; never type the number into a page. */
export const RECIPE_COUNT = recipes.length;
export const recipeArticles = (articlesRaw as RecipeArticle[]).map((a) => ({
  ...a,
  // These pages quote Peat with our notes around the quotes, so they are not "verbatim".
  tldr: a.tldr.replace("Verbatim from", "Quoted from"),
}));
export const recipeCategories = categoriesRaw as Record<string, RecipeCategoryMeta>;
export const recipeCreators = creatorsRaw.creators as { name: string; url?: string; count: number }[];
export const recipeHubs = creatorsRaw.hubs as { name: string; url?: string; count: number }[];

export const CATEGORY_ORDER: RecipeCategory[] = [
  "breakfast",
  "desserts",
  "ice-cream",
  "mains",
  "pizza-pasta-bread",
  "snacks-drinks",
  "technique",
];

export const DIET_VARIANT_META: RecipeCategoryMeta = { label: "Diet Variants", accent: "red" };

export function recipeCategoryMeta(cat: RecipeCategory | null): RecipeCategoryMeta {
  if (!cat) return { label: "General", accent: "grey" };
  if (cat === "diet-variants") return DIET_VARIANT_META;
  return recipeCategories[cat] ?? { label: cat, accent: "grey" };
}

export function findRecipeArticleFor(parentPage: string): RecipeArticle | undefined {
  return recipeArticles.find((a) => a.id === parentPage);
}

export function findRecipeOrArticleById(
  rawId: string
): { kind: "recipe"; item: RecipeCard } | { kind: "article"; item: RecipeArticle } | undefined {
  let id = rawId;
  try {
    id = decodeURIComponent(rawId);
  } catch {
    /* not percent-encoded: use as is */
  }
  id = plainId(id);
  id = KEPT_ID.get(id) ?? id;
  const recipe = recipes.find((r) => r.id === id);
  if (recipe) return { kind: "recipe", item: recipe };
  const article = recipeArticles.find((a) => a.id === id);
  if (article) return { kind: "article", item: article };
  return undefined;
}

export const featuredRecipeArticles = recipeArticles.filter(
  (a) => a.tier === "verbatim" || a.tier === "diet-variant"
);

export function cleanEditorialText(s: string): string {
  return s
    .replace(/\s*—\s*/g, ": ")
    .replace(/–/g, "-")
    .replace(/\*\*([^*]+)\*\*/g, "$1");
}
