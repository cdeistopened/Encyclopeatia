"use client";

import Link from "next/link";
import { usePlayer } from "@/contexts/PlayerContext";

export default function AudioPlayer() {
  const {
    currentEpisode,
    isPlaying,
    currentTime,
    duration,
    toggle,
    seek,
    playbackRate,
    setPlaybackRate,
  } = usePlayer();

  if (!currentEpisode) return null;

  const formatTime = (seconds: number): string => {
    if (!seconds || isNaN(seconds)) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    seek(parseFloat(e.target.value));
  };

  const cyclePlaybackRate = () => {
    const rates = [1, 1.25, 1.5, 1.75, 2, 0.75];
    const currentIndex = rates.indexOf(playbackRate);
    const nextIndex = (currentIndex + 1) % rates.length;
    setPlaybackRate(rates[nextIndex]);
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t-2 border-[#ffffff] bg-[#e8e4da] shadow-[0_-2px_0_#7d786c] safe-bottom">
      {/* Progress Bar */}
      <div className="relative h-1.5 w-full cursor-pointer bg-[#c5bfb2]">
        <div
          className="absolute left-0 top-0 h-full bg-[#1d3557]"
          style={{ width: `${duration ? (currentTime / duration) * 100 : 0}%` }}
        />
        <input
          type="range"
          min={0}
          max={duration || 100}
          value={currentTime}
          onChange={handleSeek}
          aria-label="Audio playback progress"
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </div>

      <div className="flex w-full items-center gap-3 px-4 py-2.5 sm:gap-4 sm:px-8">
        <button
          type="button"
          onClick={toggle}
          className="win-btn-navy shrink-0 px-3.5 py-1.5 text-xs font-semibold"
        >
          {isPlaying ? "Pause" : "Play"}
        </button>

        <div className="min-w-0 flex-1">
          <Link
            href={`/episode/${encodeURIComponent(currentEpisode.slug)}`}
            className="block truncate font-serif text-sm font-medium text-[#141413] hover:text-[#1d3557] hover:underline"
          >
            {currentEpisode.title.replace(/\\+"/g, '"')}
          </Link>
          <div className="flex items-center gap-2 truncate font-body text-xs text-[#6e6a62] tabular-nums">
            <span>{currentEpisode.show}</span>
            <span>·</span>
            <span>
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 font-body text-xs">
          <button
            type="button"
            onClick={() => seek(Math.max(0, currentTime - 15))}
            className="win-btn px-2.5 py-1.5 font-medium text-[#45433e]"
            title="Rewind 15s"
          >
            -15s
          </button>
          <button
            type="button"
            onClick={() => seek(Math.min(duration, currentTime + 30))}
            className="win-btn px-2.5 py-1.5 font-medium text-[#45433e]"
            title="Forward 30s"
          >
            +30s
          </button>
          <button
            type="button"
            onClick={cyclePlaybackRate}
            className="win-btn px-2.5 py-1.5 font-semibold text-[#141413] tabular-nums"
          >
            {playbackRate}x
          </button>
        </div>
      </div>
    </div>
  );
}
