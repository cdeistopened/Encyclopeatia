import type { Metadata } from "next";

const PODCASTS_TITLE = "Ray Peat Interviews & Transcripts";
const PODCASTS_DESC =
  "Search inside full transcripts or browse Ray Peat radio interviews across 13 broadcast series including Ask the Herb Doctor, Generative Energy, and Politics and Science.";

export const metadata: Metadata = {
  title: PODCASTS_TITLE,
  description: PODCASTS_DESC,
  alternates: {
    canonical: "/podcasts",
  },
  openGraph: {
    type: "website",
    title: PODCASTS_TITLE,
    description: PODCASTS_DESC,
    url: "https://raypeat.wiki/podcasts",
    images: ["/book/cover-front.jpg"],
  },
};

export default function PodcastsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}
