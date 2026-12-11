import type { Metadata } from "next";
import { WIKI_CATEGORIES } from "@/lib/navData";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ cat: string }>;
}): Promise<Metadata> {
  const { cat } = await params;
  const meta =
    WIKI_CATEGORIES.find((c) => c.key === cat) ||
    WIKI_CATEGORIES[WIKI_CATEGORIES.length - 1];

  const title = `${meta.label} Encyclopedia`;
  return {
    title,
    description: meta.desc,
    alternates: {
      canonical: `/wiki/category/${cat}`,
    },
    openGraph: {
      type: "website",
      title,
      description: meta.desc,
      url: `https://raypeat.wiki/wiki/category/${cat}`,
      images: ["/book/cover-front.jpg"],
    },
  };
}

export default function CategoryLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}
