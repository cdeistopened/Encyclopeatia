import { cache } from "react";
import fs from "fs/promises";
import path from "path";
import matter from "gray-matter";
import type { Episode } from "@/lib/types";

// The one loader for interviews. /api/episode and the server-rendered pages both use it.
const PUBLIC_DIR = path.join(process.cwd(), "public");

export interface EpisodeWithTranscript extends Episode {
  transcript: string;
  rawTranscript: string;
  hasRawTranscript: boolean;
}

export const loadEpisodes = cache(
  async (): Promise<Episode[]> =>
    JSON.parse(await fs.readFile(path.join(PUBLIC_DIR, "episodes.json"), "utf-8"))
);

// A listed file that is missing reads as "no transcript", not as an error.
async function readTranscript(filePath?: string): Promise<string | null> {
  if (!filePath) return null;
  try {
    return matter(await fs.readFile(path.join(PUBLIC_DIR, "transcripts", filePath), "utf-8")).content;
  } catch {
    return null;
  }
}

export const loadEpisode = cache(async (slug: string): Promise<EpisodeWithTranscript | null> => {
  const episode = (await loadEpisodes()).find((ep) => ep.slug === slug);
  if (!episode) return null;
  const [polished, raw] = await Promise.all([
    readTranscript(episode.filePath),
    readTranscript(episode.rawFilePath),
  ]);
  return {
    ...episode,
    transcript: polished || raw || "",
    rawTranscript: raw ?? "",
    hasRawTranscript: raw !== null,
  };
});
