"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { usePlayer } from "@/contexts/PlayerContext";

const SEEN_KEY = "rpw-book-popup-dismissed";
const BONUS_UNLOCK_KEY = "rpw-bonus-unlocked";

export default function BookPopup() {
  const pathname = usePathname();
  const { currentEpisode } = usePlayer();

  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  const suppressed =
    pathname?.startsWith("/book") ||
    pathname?.startsWith("/bonus") ||
    pathname?.startsWith("/recipes") ||
    pathname?.startsWith("/ask");

  useEffect(() => {
    if (typeof window === "undefined" || suppressed) return;
    if (sessionStorage.getItem(SEEN_KEY)) return;
    if (localStorage.getItem(BONUS_UNLOCK_KEY) === "1") return;
    const t = setTimeout(() => setOpen(true), 15000);
    return () => clearTimeout(t);
  }, [suppressed]);

  const dismiss = () => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem(SEEN_KEY, "1");
    }
    setOpen(false);
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("loading");
    try {
      const res = await fetch("/api/book/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source: "popup-launch" }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Something went wrong");
      if (typeof window !== "undefined") {
        window.localStorage.setItem(BONUS_UNLOCK_KEY, "1");
      }
      setMessage(d.message || "Unlocked.");
      setState("done");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Something went wrong");
      setState("error");
    }
  }

  if (!open || suppressed) return null;

  const bottomOffset = currentEpisode ? "bottom-20" : "bottom-4";

  if (minimized) {
    return (
      <div className={`fixed ${bottomOffset} right-4 z-50 flex items-center gap-1`}>
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="win-btn-gold px-3.5 py-2 text-xs font-semibold"
        >
          Free Bonus: Coffee Chapter PDF
        </button>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss reader bonus"
          className="win-ctrl h-8 w-7"
        >
          ×
        </button>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-label="Free Reader Bonus"
      className={`win-window fixed ${bottomOffset} right-4 z-50 w-[calc(100vw-2rem)] max-w-[330px] overflow-hidden`}
    >
      <div className="win-titlebar">
        <span className="truncate">Free Reader Bonus</span>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setMinimized(true)}
            aria-label="Minimize"
            className="win-ctrl"
          >
            _
          </button>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss"
            className="win-ctrl"
          >
            ×
          </button>
        </div>
      </div>

      <div className="bg-[#faf8f4] p-4">
        <div className="flex items-start gap-3.5">
          <Link href="/book" onClick={dismiss} className="w-14 shrink-0">
            <Image
              src="/book/cover-front.jpg"
              alt="Cover of The Elusive Quest for the Ray Peat Diet"
              width={960}
              height={1440}
              className="aspect-[2/3] w-full object-cover shadow-sm"
            />
          </Link>

          <div className="min-w-0 flex-1">
            <h3 className="font-serif text-base font-medium leading-snug text-[#141413]">
              The Ray Peat Diet
            </h3>

            {state !== "done" ? (
              <>
                <p className="mt-1 font-body text-xs leading-5 text-[#45433e]">
                  Free Chapter 4 Coffee PDF with your email.
                </p>
                <form onSubmit={submit} className="mt-2.5 flex gap-1.5">
                  <label htmlFor="popup-bonus-email" className="sr-only">
                    Email address
                  </label>
                  <input
                    id="popup-bonus-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@email.com"
                    className="win-sunken h-8 min-w-0 flex-1 px-2.5 font-body text-xs text-[#141413] placeholder:text-[#6e6a62]"
                  />
                  <button
                    type="submit"
                    disabled={state === "loading"}
                    className="win-btn-navy h-8 shrink-0 px-3 text-xs font-semibold"
                  >
                    {state === "loading" ? "..." : "Unlock"}
                  </button>
                </form>
                {state === "error" ? (
                  <p className="mt-1.5 font-body text-xs text-[#dc2626]">{message}</p>
                ) : null}
                <div className="mt-2.5 flex items-center justify-between font-body text-xs">
                  <Link
                    href="/book"
                    onClick={dismiss}
                    className="text-[#1d3557] underline underline-offset-4 hover:opacity-80"
                  >
                    View book →
                  </Link>
                  <Link
                    href="/bonus"
                    onClick={dismiss}
                    className="text-[#45433e] hover:text-[#141413] hover:underline"
                  >
                    Preview bonus
                  </Link>
                </div>
              </>
            ) : (
              <div className="mt-1.5 space-y-2.5">
                <p className="font-body text-xs leading-5 text-[#45433e]">{message}</p>
                <div className="flex flex-wrap items-center gap-2 font-body text-xs">
                  <a
                    href="/book/sample-chapter-coffee.pdf"
                    download="The-Ray-Peat-Diet-Chapter-4-Coffee.pdf"
                    className="win-btn-navy px-3 py-1.5 text-xs font-semibold"
                  >
                    Coffee PDF ↓
                  </a>
                  <Link
                    href="/bonus"
                    onClick={dismiss}
                    className="win-btn px-3 py-1.5 text-xs font-medium"
                  >
                    Recipes →
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
