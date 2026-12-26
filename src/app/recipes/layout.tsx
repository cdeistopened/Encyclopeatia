import type { Metadata } from "next";
import { RECIPE_COUNT } from "@/lib/recipesData";

const RECIPES_TITLE = "Ray Peat Recipes";
const RECIPES_DESC =
  `Kitchen staples Ray Peat described himself, plus ${RECIPE_COUNT} recipes and kitchen tips across breakfast, desserts, ice cream, mains, bread, snacks, and technique.`;

// The list reads ?category= from the address; without this the HTML is only "Loading recipes...".
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: RECIPES_TITLE,
    template: "%s · Ray Peat Wiki",
  },
  description: RECIPES_DESC,
  alternates: {
    canonical: "/recipes",
  },
  openGraph: {
    type: "website",
    title: RECIPES_TITLE,
    description: RECIPES_DESC,
    url: "https://raypeat.wiki/recipes",
    images: ["/book/cover-front.jpg"],
  },
};

export default function RecipesLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}
