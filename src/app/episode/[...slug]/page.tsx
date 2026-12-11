"use client";

import { use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { EditorialShell } from "@/components/EditorialShell";
import { getShow } from "@/data/shows";

interface EpisodeWithTranscript {
  slug: string;
  title: string;
  show: string;
  date: string;
  duration?: string;
  audioUrl: string | null;
  speakers: string[];
  filePath: string;
  transcript: string;
  rawTranscript?: string;
  hasRawTranscript?: boolean;
}

interface TranscriptBlock {
  type: "speaker" | "section" | "paragraph";
  speaker?: string;
  content: string;
}

function parseTranscript(markdown: string): TranscriptBlock[] {
  const blocks: TranscriptBlock[] = [];
  const lines = markdown.split("\n");
  let currentParagraph: string[] = [];
  let inFrontmatter = false;

  for (const line of lines) {
    if (line.trim() === "---") {
      inFrontmatter = !inFrontmatter;
      continue;
    }
    if (inFrontmatter) continue;

    if (line.startsWith("## ")) {
      if (currentParagraph.length > 0) {
        blocks.push({ type: "paragraph", content: currentParagraph.join(" ") });
        currentParagraph = [];
      }
      blocks.push({ type: "section", content: line.replace("## ", "") });
      continue;
    }

    if (line.startsWith("# ")) continue;

    const speakerMatch = line.match(/^\*\*([^*]+)\*\*:?\s*(.*)/);
    if (speakerMatch) {
      if (currentParagraph.length > 0) {
        blocks.push({ type: "paragraph", content: currentParagraph.join(" ") });
        currentParagraph = [];
      }
      blocks.push({
        type: "speaker",
        speaker: speakerMatch[1].trim(),
        content: speakerMatch[2] || "",
      });
      continue;
    }

    if (line.trim() === "") {
      if (currentParagraph.length > 0) {
        blocks.push({ type: "paragraph", content: currentParagraph.join(" ") });
        currentParagraph = [];
      }
      continue;
    }

    currentParagraph.push(line.trim());
  }

  if (currentParagraph.length > 0) {
    blocks.push({ type: "paragraph", content: currentParagraph.join(" ") });
  }

  return blocks;
}

function getSpeakerClass(speaker: string): string {
  const lower = speaker.toLowerCase();
  if (lower.includes("peat") || lower.includes("ray")) {
    return "speaker-label speaker-peat";
  }
  return "speaker-label speaker-host";
}

function formatTime(seconds: number): string {
  if (!seconds || isNaN(seconds)) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export default function EpisodePage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug: slugParts } = use(params);
  const slug = slugParts.join("/");
  const [episode, setEpisode] = useState<EpisodeWithTranscript | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showRawTranscript, setShowRawTranscript] = useState(false);

  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);

  useEffect(() => {
    fetch(`/api/episode/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (!res.ok) throw new Error("Episode not found");
        return res.json();
      })
      .then((data) => {
        setEpisode(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [slug]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime);
    const onDurationChange = () => setDuration(audio.duration);
    const onEnded = () => setIsPlaying(false);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);

    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("durationchange", onDurationChange);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);

    return () => {
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("durationchange", onDurationChange);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
    };
  }, [episode]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) audioRef.current.pause();
    else audioRef.current.play();
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const handlePlaybackRateChange = () => {
    const rates = [1, 1.25, 1.5, 1.75, 2];
    const nextRate = rates[(rates.indexOf(playbackRate) + 1) % rates.length];
    setPlaybackRate(nextRate);
    if (audioRef.current) audioRef.current.playbackRate = nextRate;
  };

  if (loading) {
    return (
      <EditorialShell>
        <div className="w-full max-w-[1320px] px-5 py-12 sm:px-8 xl:px-10 font-body text-sm text-[#6e6a62]">
          Loading episode...
        </div>
      </EditorialShell>
    );
  }

  if (error || !episode) {
    return (
      <EditorialShell>
        <div className="w-full max-w-[1320px] px-5 py-12 sm:px-8 xl:px-10">
          <h1 className="editorial-h1 text-[#141413]">Episode not found</h1>
          <p className="editorial-prose mt-3">{error || "Unable to load episode."}</p>
          <Link href="/podcasts" className="win-btn mt-6 px-4 py-2 text-xs font-medium">
            ← All interviews
          </Link>
        </div>
      </EditorialShell>
    );
  }

  const showInfo = getShow(episode.show);
  const activeTranscript =
    showRawTranscript && episode.rawTranscript ? episode.rawTranscript : episode.transcript;
  const transcriptBlocks = parseTranscript(activeTranscript);
  const formattedDate =
    episode.date && !isNaN(new Date(episode.date).getTime())
      ? new Date(episode.date).toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
        })
      : null;

  return (
    <EditorialShell>
      <article className="w-full max-w-[1320px] px-5 py-6 sm:px-8 sm:py-8 xl:px-10">
        <div className="flex flex-col gap-8 xl:flex-row xl:items-start xl:gap-10">
          <div className="min-w-0 flex-1 max-w-[74ch]">
            <Link
              href="/podcasts"
              className="font-body text-xs text-[#6e6a62] hover:text-[#141413] hover:underline"
            >
              ← Interviews
            </Link>

            <div className="mt-4 font-body text-xs text-[#6e6a62] tabular-nums">
              <Link
                href={`/podcasts?show=${encodeURIComponent(episode.show)}`}
                className="font-semibold text-[#1d3557] hover:underline"
              >
                {showInfo.name}
              </Link>
              {formattedDate ? ` · ${formattedDate}` : ""}
              {episode.duration ? ` · ${episode.duration}` : ""}
            </div>

            <h1 className="editorial-h1 mt-3 text-[#141413]">
              {episode.title.replace(/\\+"/g, '"')}
            </h1>

            {/* Audio Player */}
            {episode.audioUrl ? (
              <div className="win-panel !bg-[#f0ece2] mt-6 p-4">
                <audio ref={audioRef} src={episode.audioUrl} preload="metadata" />
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="win-btn-navy shrink-0 px-4 py-1.5 text-xs font-semibold"
                  >
                    {isPlaying ? "Pause" : "Listen"}
                  </button>

                  <div className="flex min-w-[180px] flex-1 items-center gap-3">
                    <span className="font-body text-xs text-[#6e6a62] tabular-nums">
                      {formatTime(currentTime)}
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={duration || 100}
                      value={currentTime}
                      onChange={handleSeek}
                      aria-label="Audio seek bar"
                      className="h-1.5 flex-1 cursor-pointer appearance-none bg-[#c5bfb2] accent-[#1d3557]"
                    />
                    <span className="font-body text-xs text-[#6e6a62] tabular-nums">
                      {formatTime(duration)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handlePlaybackRateChange}
                    className="win-btn px-3 py-1.5 text-xs font-semibold text-[#141413] tabular-nums"
                  >
                    {playbackRate}x
                  </button>
                </div>
              </div>
            ) : null}

            {/* Transcript Controls */}
            {episode.hasRawTranscript ? (
              <div className="mt-6 flex items-center gap-2 font-body text-xs">
                <button
                  type="button"
                  onClick={() => setShowRawTranscript(false)}
                  className={
                    !showRawTranscript
                      ? "win-btn-navy px-3.5 py-1.5 text-xs font-semibold"
                      : "win-btn px-3.5 py-1.5 text-xs"
                  }
                >
                  Polished transcript
                </button>
                <button
                  type="button"
                  onClick={() => setShowRawTranscript(true)}
                  className={
                    showRawTranscript
                      ? "win-btn-navy px-3.5 py-1.5 text-xs font-semibold"
                      : "win-btn px-3.5 py-1.5 text-xs"
                  }
                >
                  Raw transcript
                </button>
              </div>
            ) : null}

            {/* Transcript Body */}
            <div className="prose mt-8">
              {transcriptBlocks.length === 0 ? (
                <p className="text-[#6e6a62]">Transcript not yet available for this episode.</p>
              ) : (
                transcriptBlocks.map((block, i) => {
                  if (block.type === "section") {
                    return <h2 key={i}>{block.content}</h2>;
                  }
                  if (block.type === "speaker") {
                    return (
                      <div key={i} className="mt-6 first:mt-0">
                        <div className={getSpeakerClass(block.speaker || "")}>
                          {block.speaker}
                        </div>
                        {block.content ? <p className="mt-0.5">{block.content}</p> : null}
                      </div>
                    );
                  }
                  return <p key={i}>{block.content}</p>;
                })
              )}
            </div>
          </div>

          {/* Side Metadata Card */}
          <aside className="w-full shrink-0 xl:sticky xl:top-20 xl:w-64 space-y-4">
            <div className="win-panel !bg-[#f0ece2] p-4 space-y-3 font-body text-xs text-[#45433e]">
              <div className="font-semibold uppercase tracking-wider text-[#6e6a62]">
                Series Info
              </div>
              <div className="font-serif text-base font-medium text-[#141413]">
                {showInfo.name}
              </div>
              {showInfo.host ? (
                <p className="text-[#45433e]">Host: {showInfo.host}</p>
              ) : null}
              <div className="space-y-1.5 border-t border-[#d6d0c4] pt-2.5">
                <Link
                  href={`/podcasts?show=${encodeURIComponent(episode.show)}`}
                  className="win-btn w-full justify-start px-3 py-1.5 text-xs font-medium"
                >
                  More from {episode.show} →
                </Link>
                <Link
                  href="/ask"
                  className="win-btn w-full justify-start px-3 py-1.5 text-xs font-medium"
                >
                  Ask Peat Mail →
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </article>
    </EditorialShell>
  );
}
