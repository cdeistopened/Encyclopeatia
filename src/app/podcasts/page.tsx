import { loadEpisodes } from "@/lib/episodeContent";
import PodcastsClient from "./PodcastsClient";

// The page reads ?show= from the address, so it has to render per request.
export const dynamic = "force-dynamic";

export default async function PodcastsPage() {
  return <PodcastsClient episodes={await loadEpisodes()} />;
}
