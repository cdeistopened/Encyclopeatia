import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cleanTitleText, cleanTldrText } from "@/lib/navData";
import { loadWikiArticle } from "@/lib/wikiContent";
import WikiArticleView from "./WikiArticleView";

const SITE_URL = "https://raypeat.wiki";
const FALLBACK_TITLE = "Encyclopedia Entry";
const FALLBACK_DESC =
  "Primary-source synthesis from Raymond Peat's interviews, newsletters, and articles.";

function trimDescription(raw?: string): string {
  const cleaned = cleanTldrText(raw).trim();
  if (!cleaned) return FALLBACK_DESC;
  if (cleaned.length <= 160) return cleaned;
  return cleaned.slice(0, 157).replace(/\s+\S*$/, "") + "...";
}

// Next hands pages their slug still percent-encoded.
async function getArticle(params: Promise<{ slug: string[] }>) {
  const { slug } = await params;
  return loadWikiArticle(decodeURIComponent(slug.join("/")));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const article = await getArticle(params);

  if (!article) {
    return {
      title: FALLBACK_TITLE,
      description: FALLBACK_DESC,
    };
  }

  const title = cleanTitleText(article.title);
  const description = trimDescription(article.tldr);
  const canonicalPath = `/wiki/${article.slug}`;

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
  const article = await getArticle(params);
  if (!article) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: cleanTitleText(article.title),
    description: trimDescription(article.tldr),
    url: `${SITE_URL}/wiki/${article.slug}`,
    ...(article.updated && !isNaN(new Date(article.updated).getTime())
      ? { dateModified: new Date(article.updated).toISOString().split("T")[0] }
      : {}),
    isPartOf: {
      "@type": "WebSite",
      name: "Ray Peat Wiki",
      url: SITE_URL,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <WikiArticleView article={article} />
    </>
  );
}
