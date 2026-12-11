import fs from "fs/promises";
import path from "path";
import matter from "gray-matter";
import type { MetadataRoute } from "next";
import { WIKI_CATEGORIES } from "@/lib/navData";
import { recipeArticles, recipes } from "@/lib/recipesData";

const WIKI_DIR = path.join(process.cwd(), "public", "wiki");
const EPISODES_PATH = path.join(process.cwd(), "public", "episodes.json");
const SITE_URL = "https://raypeat.wiki";

function encodeSlugPath(slug: string): string {
  return slug
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");
}

// Recursively find all markdown files in the wiki directory.
// Mirrors src/app/api/wiki/[...slug]/route.ts so the sitemap matches what
// actually resolves as an article.
async function getAllWikiFiles(dir: string, baseDir: string = dir): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await getAllWikiFiles(fullPath, baseDir)));
    } else if (entry.name.endsWith(".md") && !entry.name.startsWith(".")) {
      const relativePath = path.relative(baseDir, fullPath);
      files.push(relativePath);
    }
  }

  return files;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const files = await getAllWikiFiles(WIKI_DIR);

  const entries = await Promise.all(
    files.map(async (filePath) => {
      const fullPath = path.join(WIKI_DIR, filePath);
      const [raw, stat] = await Promise.all([
        fs.readFile(fullPath, "utf-8"),
        fs.stat(fullPath),
      ]);
      const { data } = matter(raw);
      const slug = filePath.replace(/\.md$/, "");

      const isArticle =
        (data.category || data.status) &&
        !slug.includes("STYLE-GUIDE") &&
        !slug.includes("WIKI-");
      if (!isArticle) return null;

      const dateField = data.updated || data.created;
      const parsedDate = dateField ? new Date(dateField) : null;
      const lastModified =
        parsedDate && !isNaN(parsedDate.getTime()) ? parsedDate : stat.mtime;

      return {
        url: `${SITE_URL}/wiki/${encodeSlugPath(slug)}`,
        lastModified,
      };
    })
  );

  const articles = entries.filter(
    (e): e is { url: string; lastModified: Date } => e !== null
  );

  const categoryUrls: MetadataRoute.Sitemap = WIKI_CATEGORIES.map((cat) => ({
    url: `${SITE_URL}/wiki/category/${cat.key}`,
    lastModified: new Date(),
  }));

  const recipeIds = Array.from(
    new Set([...recipeArticles.map((a) => a.id), ...recipes.map((r) => r.id)])
  );
  const recipeUrls: MetadataRoute.Sitemap = recipeIds.map((id) => ({
    url: `${SITE_URL}/recipes/${encodeURIComponent(id)}`,
    lastModified: new Date(),
  }));

  let episodeUrls: MetadataRoute.Sitemap = [];
  try {
    const rawEpisodes = await fs.readFile(EPISODES_PATH, "utf-8");
    const parsedEpisodes = JSON.parse(rawEpisodes) as Array<{
      slug: string;
      date?: string;
    }>;
    episodeUrls = parsedEpisodes.map((ep) => {
      const parsedDate = ep.date ? new Date(ep.date) : null;
      const lastModified =
        parsedDate && !isNaN(parsedDate.getTime()) ? parsedDate : new Date();
      return {
        url: `${SITE_URL}/episode/${encodeSlugPath(ep.slug)}`,
        lastModified,
      };
    });
  } catch {
    episodeUrls = [];
  }

  return [
    {
      url: `${SITE_URL}/`,
      lastModified: new Date(),
    },
    {
      url: `${SITE_URL}/book`,
      lastModified: new Date(),
    },
    {
      url: `${SITE_URL}/bonus`,
      lastModified: new Date(),
    },
    {
      url: `${SITE_URL}/recipes`,
      lastModified: new Date(),
    },
    {
      url: `${SITE_URL}/podcasts`,
      lastModified: new Date(),
    },
    {
      url: `${SITE_URL}/ask`,
      lastModified: new Date(),
    },
    {
      url: `${SITE_URL}/methodology`,
      lastModified: new Date(),
    },
    {
      url: `${SITE_URL}/contribute`,
      lastModified: new Date(),
    },
    ...categoryUrls,
    ...articles,
    ...recipeUrls,
    ...episodeUrls,
  ];
}
