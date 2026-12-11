import type { Metadata, Viewport } from "next";
import "./globals.css";
import { PlayerProvider } from "@/contexts/PlayerContext";
import AudioPlayer from "@/components/AudioPlayer";
import BookPopup from "@/components/BookPopup";

const SITE_URL = "https://raypeat.wiki";
const DEFAULT_TITLE = "Ray Peat Wiki · Bioenergetic Encyclopedia, Book & Recipes";
const DEFAULT_DESC =
  "Search Ray Peat's bioenergetic encyclopedia, 260+ interview transcripts, recipes, and The Elusive Quest for the Ray Peat Diet.";

const WEBSITE_JSONLD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Ray Peat Wiki",
  url: SITE_URL,
  description: DEFAULT_DESC,
  potentialAction: {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: `${SITE_URL}/?q={search_term_string}`,
    },
    "query-input": "required name=search_term_string",
  },
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: DEFAULT_TITLE,
    template: "%s · Ray Peat Wiki",
  },
  description: DEFAULT_DESC,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName: "Ray Peat Wiki",
    url: SITE_URL,
    title: DEFAULT_TITLE,
    description: DEFAULT_DESC,
    images: [
      {
        url: "/book/cover-front.jpg",
        width: 960,
        height: 1440,
        alt: "The Elusive Quest for the Ray Peat Diet",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESC,
    images: ["/book/cover-front.jpg"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400..600;1,6..72,400&family=Noto+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen antialiased bg-[#faf8f4] text-[#141413]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(WEBSITE_JSONLD) }}
        />
        <PlayerProvider>
          {children}
          <AudioPlayer />
          <BookPopup />
        </PlayerProvider>
      </body>
    </html>
  );
}
