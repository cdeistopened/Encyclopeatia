import type { Metadata } from "next";
import { RECIPE_COUNT } from "@/lib/recipesData";

const BONUS_TITLE = `Free Reader Bonus: ${RECIPE_COUNT} Recipes and Tips + Chapter 4 Coffee PDF`;
const BONUS_DESC =
  `${RECIPE_COUNT} Peat-style recipes and kitchen tips, open to everyone, plus the Chapter 4 Coffee PDF from the print edition.`;

export const metadata: Metadata = {
  title: BONUS_TITLE,
  description: BONUS_DESC,
  alternates: {
    canonical: "/bonus",
  },
  openGraph: {
    type: "website",
    title: BONUS_TITLE,
    description: BONUS_DESC,
    url: "https://raypeat.wiki/bonus",
    images: [
      {
        url: "/book/spread-coffee.jpg",
        alt: "Chapter 4 Coffee interior spread from The Elusive Quest for the Ray Peat Diet",
      },
    ],
  },
};

export default function BonusLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}
