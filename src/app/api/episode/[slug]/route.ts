import { NextResponse } from "next/server";
import { loadEpisode } from "@/lib/episodeContent";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;

  try {
    const episode = await loadEpisode(decodeURIComponent(slug));
    return episode
      ? NextResponse.json(episode)
      : NextResponse.json({ error: "Episode not found" }, { status: 404 });
  } catch (error) {
    console.error("Error loading episode:", error);
    return NextResponse.json(
      { error: "Failed to load episode" },
      { status: 500 }
    );
  }
}
