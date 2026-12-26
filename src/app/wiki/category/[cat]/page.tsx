import { loadWikiIndex } from "@/lib/wikiContent";
import CategoryClient from "./CategoryClient";

export default async function CategoryPage({ params }: { params: Promise<{ cat: string }> }) {
  const { cat } = await params;
  const articles = (await loadWikiIndex()).filter((a) =>
    a.slug.toLowerCase().startsWith(`${cat}/`)
  );
  return <CategoryClient cat={cat} articles={articles} />;
}
