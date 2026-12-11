import type { Metadata } from "next";
import { BOOK_EDITIONS, BOOK_META } from "@/data/book";

const BOOK_TITLE = BOOK_META.title;
const BOOK_DESC =
  "348-page print edition in Ray Peat's own words, with twelve kitchen cards, 346 source notes, free Chapter 4 Coffee PDF, and online companion recipes.";

const BOOK_JSONLD = {
  "@context": "https://schema.org",
  "@type": "Book",
  name: BOOK_META.title,
  alternateName: BOOK_META.subtitle,
  isbn: "979-8-16596-400-8",
  numberOfPages: BOOK_META.pages,
  inLanguage: "en",
  about: {
    "@type": "Person",
    name: "Raymond Peat",
  },
  image: "https://raypeat.wiki/book/cover-front.jpg",
  url: "https://raypeat.wiki/book",
  description: BOOK_DESC,
  offers: BOOK_EDITIONS.map((ed) => ({
    "@type": "Offer",
    name: ed.label,
    price: ed.price.replace(/[^0-9.]/g, ""),
    priceCurrency: "USD",
    url: ed.amazonUrl || "https://raypeat.wiki/book",
  })),
};

export const metadata: Metadata = {
  title: BOOK_TITLE,
  description: BOOK_DESC,
  alternates: {
    canonical: "/book",
  },
  openGraph: {
    type: "book",
    title: BOOK_TITLE,
    description: BOOK_DESC,
    url: "https://raypeat.wiki/book",
    images: [
      {
        url: "/book/cover-front.jpg",
        width: 960,
        height: 1440,
        alt: "Cover of The Elusive Quest for the Ray Peat Diet",
      },
    ],
  },
};

export default function BookLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(BOOK_JSONLD) }}
      />
      {children}
    </>
  );
}
