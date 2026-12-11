import fs from "fs/promises";
import path from "path";
import matter from "gray-matter";
import type { Metadata } from "next";
import { cleanTitleText, cleanTldrText } from "@/lib/navData";
import WikiArticleClient from "./WikiArticleClient";

const WIKI_DIR = path.join(process.cwd(), "public", "wiki");
const SITE_URL = "https://raypeat.wiki";
const FALLBACK_TITLE = "Encyclopedia Entry";
const FALLBACK_DESC =
  "Primary-source synthesis from Raymond Peat's interviews, newsletters, and articles.";

interface ResolvedArticleMeta {
  title: string;
  tldr?: string;
  category?: string;
  updated?: string;
  resolvedSlug: string;
}

function trimDescription(raw?: string): string {
  const cleaned = cleanTldrText(raw).trim();
  if (!cleaned) return FALLBACK_DESC;
  if (cleaned.length <= 160) return cleaned;
  return cleaned.slice(0, 157).replace(/\s+\S*$/, "") + "...";
}

// Recursively find all markdown files in the wiki directory.
// Mirrors src/app/api/wiki/[...slug]/route.ts so slug resolution stays in sync.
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

// Resolve a slug to its article frontmatter metadata using the same lookup order as the
// API route: direct path first, then a basename search across all files.
async function resolveArticleMeta(slugParts: string[]): Promise<ResolvedArticleMeta | null> {
  if (!slugParts || slugParts.length === 0) return null;
  const slugPath = slugParts.join("/");
  const filePath = path.join(WIKI_DIR, `${slugPath}.md`);

  const extractMeta = (fileContent: string, resolvedSlug: string): ResolvedArticleMeta => {
    const { data } = matter(fileContent);
    const updatedRaw = data.updated || data.created;
    const updated = updatedRaw ? String(updatedRaw) : undefined;
    return {
      title: String(data.title || slugPath.split("/").pop() || slugPath),
      tldr: data.tldr ? String(data.tldr) : undefined,
      category: data.category ? String(data.category) : undefined,
      updated,
      resolvedSlug,
    };
  };

  try {
    const fileContent = await fs.readFile(filePath, "utf-8");
    return extractMeta(fileContent, slugPath);
  } catch {
    try {
      const files = await getAllWikiFiles(WIKI_DIR);
      const matchingFile = files.find(
        (f) => path.basename(f, ".md") === slugParts[slugParts.length - 1]
      );
      if (matchingFile) {
        const fullPath = path.join(WIKI_DIR, matchingFile);
        const fileContent = await fs.readFile(fullPath, "utf-8");
        return extractMeta(fileContent, matchingFile.replace(/\.md$/, ""));
      }
    } catch {
      // fall through to null below
    }
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const meta = await resolveArticleMeta(slug);

  if (!meta) {
    return {
      title: FALLBACK_TITLE,
      description: FALLBACK_DESC,
    };
  }

  const title = cleanTitleText(meta.title);
  const description = trimDescription(meta.tldr);
  const canonicalPath = `/wiki/${meta.resolvedSlug}`;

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
      url: `${SITE_URL}${canonicalPath}`,
      images: ["/book/cover-front.jpg"],
    },
  };
}

export default async function WikiPage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const meta = await resolveArticleMeta(slug);

  const jsonLd = meta
    ? {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: cleanTitleText(meta.title),
        description: trimDescription(meta.tldr),
        url: `${SITE_URL}/wiki/${meta.resolvedSlug}`,
        ...(meta.updated && !isNaN(new Date(meta.updated).getTime())
          ? { dateModified: new Date(meta.updated).toISOString().split("T")[0] }
          : {}),
        isPartOf: {
          "@type": "WebSite",
          name: "Ray Peat Wiki",
          url: SITE_URL,
        },
      }
    : null;

  return (
    <>
      {jsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      ) : null}
      <WikiArticleClient params={params} />
    </>
  );
}
