import { NextResponse } from "next/server";
import { loadWikiArticle, loadWikiIndex } from "@/lib/wikiContent";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string[] }> }
) {
  const { slug } = await context.params;

  // Handle index request
  if (!slug || slug.length === 0 || (slug.length === 1 && slug[0] === "index")) {
    try {
      return NextResponse.json({ articles: await loadWikiIndex() });
    } catch (error) {
      console.error("Error listing wiki articles:", error);
      return NextResponse.json({ error: "Failed to list articles" }, { status: 500 });
    }
  }

  // Handle single article request
  const article = await loadWikiArticle(slug.join("/")).catch(() => null);
  return article
    ? NextResponse.json(article)
    : NextResponse.json({ error: "Article not found" }, { status: 404 });
}
