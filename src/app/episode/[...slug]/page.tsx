import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadEpisode } from "@/lib/episodeContent";
import EpisodeClient from "./EpisodeClient";

type Props = { params: Promise<{ slug: string[] }> };

// Site links write the slash in the slug as %2F, and Next hands it over still encoded.
async function getEpisode(params: Props["params"]) {
  const { slug } = await params;
  return loadEpisode(decodeURIComponent(slug.join("/")));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const episode = await getEpisode(params);
  if (!episode) return { title: "Episode not found" };

  const title = episode.title.replace(/\\+"/g, '"');
  const canonical = `/episode/${episode.slug}`;
  return {
    title,
    alternates: { canonical },
    openGraph: { type: "article", title, url: canonical, images: ["/book/cover-front.jpg"] },
  };
}

export default async function EpisodePage({ params }: Props) {
  const episode = await getEpisode(params);
  if (!episode) notFound();
  return <EpisodeClient episode={episode} />;
}
