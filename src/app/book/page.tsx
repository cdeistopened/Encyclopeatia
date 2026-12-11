"use client";

import { useState } from "react";
import Link from "next/link";
import { EditorialShell } from "@/components/EditorialShell";
import { BOOK_EDITIONS, BOOK_META, BOOK_PARTS, type BookEdition } from "@/data/book";
import { RECIPE_COUNT, cleanEditorialText } from "@/lib/recipesData";

type GalleryView = "front" | "wrap" | "coffee" | "inside";

const GALLERY_VIEWS: { id: GalleryView; label: string; src: string; caption: string }[] = [
  {
    id: "front",
    label: "Front Cover",
    src: "/book/cover-front.jpg",
    caption: "First Edition front cover.",
  },
  {
    id: "wrap",
    label: "Full 6 × 9 Wrap",
    src: "/book/cover-wrap.jpg",
    caption: "Complete 6 × 9 in matte paperback wrap (back cover, spine, front panel).",
  },
  {
    id: "coffee",
    label: "Ch. 4 Spread",
    src: "/book/spread-coffee.jpg",
    caption: "Interior spread (pp. 90-91): editorial framing and verbatim Q&A.",
  },
  {
    id: "inside",
    label: "Notes & Mailbag",
    src: "/book/spread-inside.jpg",
    caption: "Correspondence box and numbered primary-source notes (pp. 96-97).",
  },
];

const BONUS_UNLOCK_KEY = "rpw-bonus-unlocked";

export default function BookPage() {
  const [selectedEdition, setSelectedEdition] = useState<BookEdition["id"]>("paperback");
  const [view, setView] = useState<GalleryView>("front");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "done" | "error">("idle");
  const [feedback, setFeedback] = useState("");

  const currentView = GALLERY_VIEWS.find((v) => v.id === view) ?? GALLERY_VIEWS[0];
  const currentEdition = BOOK_EDITIONS.find((e) => e.id === selectedEdition) ?? BOOK_EDITIONS[0];

  function jumpTo(id: string) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  }

  async function handleBonusSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || status === "submitting") return;
    setStatus("submitting");
    setFeedback("");
    try {
      const res = await fetch("/api/book/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          source: "wiki-book-page",
          edition: selectedEdition,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not unlock right now.");
      if (typeof window !== "undefined") {
        window.localStorage.setItem(BONUS_UNLOCK_KEY, "1");
      }
      setFeedback(
        cleanEditorialText(
          data.message || "Unlocked. Your Chapter 4 PDF and companion cookbook are ready."
        )
      );
      setStatus("done");
    } catch (err) {
      setFeedback(
        err instanceof Error ? cleanEditorialText(err.message) : "Could not unlock right now."
      );
      setStatus("error");
    }
  }

  return (
    <EditorialShell>
      {/* 1. Full-Width Book Hero */}
      <section className="w-full max-w-[1360px] px-5 pt-8 pb-14 sm:px-8 sm:pt-12 xl:px-10">
        <div className="win-window overflow-hidden">
          <div className="win-titlebar">
            <span>{BOOK_META.title}</span>
          </div>

          <div className="bg-[#faf8f4] p-6 sm:p-10">
            <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12">
              <div className="md:col-span-7">
                <h1 className="editorial-h1 text-[#141413]">{BOOK_META.title}</h1>
                <p className="mt-3 font-serif text-xl italic leading-7 text-[#45433e] sm:text-2xl sm:leading-9">
                  {BOOK_META.subtitle}
                </p>
                <p className="editorial-lead mt-4">
                  Ray Peat never wrote an introductory diet book. This volume brings together his
                  interviews, letters, and newsletters in his own words, paired with kitchen cards
                  in the book and {RECIPE_COUNT} recipes and kitchen tips online.
                </p>

                {status !== "done" ? (
                  <form onSubmit={handleBonusSubmit} className="mt-6 max-w-[540px]">
                    <div className="flex flex-col gap-2.5 sm:flex-row">
                      <label htmlFor="book-hero-email" className="sr-only">
                        Email address
                      </label>
                      <input
                        id="book-hero-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@email.com"
                        className="win-sunken h-11 w-full min-w-0 sm:flex-1 px-3.5 font-body text-sm text-[#141413] placeholder:text-[#6e6a62]"
                      />
                      <button
                        type="submit"
                        disabled={status === "submitting"}
                        className="win-btn-gold h-11 px-5 font-body text-xs font-semibold sm:text-sm sm:whitespace-nowrap"
                      >
                        {status === "submitting" ? "One moment..." : "Get the Free Chapter"}
                      </button>
                    </div>
                    {status === "error" && feedback ? (
                      <p className="mt-2 font-body text-xs font-medium text-[#dc2626]">{feedback}</p>
                    ) : null}
                  </form>
                ) : (
                  <div className="mt-6 space-y-2.5">
                    <p className="font-body text-sm font-medium text-[#1d3557]">{feedback}</p>
                    <div className="flex flex-wrap items-center gap-3">
                      <a
                        href={BOOK_META.samplePdfUrl}
                        download="The-Ray-Peat-Diet-Chapter-4-Coffee.pdf"
                        className="win-btn-gold h-10 px-5 font-body text-sm font-semibold whitespace-nowrap"
                      >
                        Download Chapter 4 PDF ↓
                      </a>
                      <Link
                        href="/bonus"
                        className="win-btn-navy h-10 px-5 font-body text-sm font-semibold whitespace-nowrap"
                      >
                        Open Reader Bonus →
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-center md:col-span-5 md:justify-end">
                <div className="relative w-60 pb-7 sm:w-72 sm:pb-8 group">
                  <a
                    href={currentEdition.amazonUrl || "#editions"}
                    target={currentEdition.amazonUrl ? "_blank" : undefined}
                    rel={currentEdition.amazonUrl ? "noreferrer" : undefined}
                    onClick={
                      currentEdition.amazonUrl
                        ? undefined
                        : (e) => {
                            e.preventDefault();
                            jumpTo("editions");
                          }
                    }
                    className="block transition-transform duration-300 group-hover:-translate-y-1"
                  >
                    <img
                      src="/book/cover-front.jpg"
                      alt="Cover of The Elusive Quest for the Ray Peat Diet"
                      className="aspect-[2/3] w-full object-cover shadow-[0_24px_50px_-14px_rgba(20,20,19,0.32)]"
                    />
                  </a>
                  {currentEdition.amazonUrl ? (
                    <a
                      href={currentEdition.amazonUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="win-btn-gold absolute inset-x-4 bottom-0 px-4 py-2 text-center font-body text-sm font-semibold shadow-[0_6px_16px_rgba(20,20,19,0.3)] whitespace-nowrap"
                    >
                      Order on Amazon ↗
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => jumpTo("editions")}
                      className="win-btn-gold absolute inset-x-4 bottom-0 px-4 py-2 text-center font-body text-sm font-semibold shadow-[0_6px_16px_rgba(20,20,19,0.3)] whitespace-nowrap"
                    >
                      Print Editions &amp; Specs ↓
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Verified Verbatim Quotes */}
      <section className="w-full max-w-[1360px] px-5 py-6 sm:px-8 xl:px-10">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <figure className="win-panel p-6">
            <blockquote className="font-serif text-xl italic leading-8 text-[#141413]">
              &ldquo;The relation of energy to structure is, I think, the central question of
              biology. Anytime you flow energy through a system, it is creative and creates
              structure.&rdquo;
            </blockquote>
            <figcaption className="mt-3 font-body text-xs leading-5 text-[#6e6a62]">
              Ray Peat · Chapter 2, Energy Creates Structure
            </figcaption>
          </figure>

          <figure className="win-panel p-6">
            <blockquote className="font-serif text-xl italic leading-8 text-[#141413]">
              &ldquo;I make a lot of custards... Just eggs, milk, sugar, and vanilla.&rdquo;
            </blockquote>
            <figcaption className="mt-3 font-body text-xs leading-5 text-[#6e6a62]">
              Ray Peat ·{" "}
              <Link
                href="/recipes/custard"
                className="font-medium text-[#1d3557] underline underline-offset-4 hover:opacity-80"
              >
                Read the custard recipe
              </Link>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* 3. Print Editions & Interior Spread Viewer */}
      <section id="editions" className="w-full max-w-[1360px] px-5 py-10 sm:px-8 xl:px-10">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="win-panel !bg-[#f0ece2] flex justify-center p-6">
              <img
                src={currentView.src}
                alt={currentView.caption}
                className={
                  view === "front"
                    ? "aspect-[2/3] w-52 object-cover shadow-[0_20px_44px_-14px_rgba(20,20,19,0.26)]"
                    : "max-h-[360px] w-full object-contain shadow-[0_16px_36px_-14px_rgba(20,20,19,0.22)]"
                }
              />
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {GALLERY_VIEWS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setView(v.id)}
                  className={
                    view === v.id
                      ? "win-btn-navy px-3 py-1.5 text-xs font-semibold"
                      : "win-btn px-3 py-1.5 text-xs"
                  }
                >
                  {v.label}
                </button>
              ))}
            </div>
            <p className="mt-2 font-body text-xs leading-4 text-[#6e6a62]">
              {currentView.caption}
            </p>
          </div>

          <div className="lg:col-span-7">
            <h2 className="editorial-h2 text-[#141413]">Print &amp; Digital Editions</h2>
            <p className="editorial-prose mt-2">
              Typeset at 6 × 9 inches for reading in the kitchen or armchair. Every print copy
              includes a QR code linking to the online recipes and reader bonus.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-3">
              {BOOK_EDITIONS.map((ed) => {
                const active = selectedEdition === ed.id;
                return (
                  <button
                    key={ed.id}
                    type="button"
                    onClick={() => setSelectedEdition(ed.id)}
                    className={
                      active
                        ? "win-btn-navy flex-col items-start justify-start p-4 text-left"
                        : "win-panel flex-col items-start justify-start p-4 text-left hover:bg-[#f6f3eb] cursor-pointer"
                    }
                  >
                    <div className="flex w-full flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                      <span className="font-body text-sm font-semibold">{ed.label}</span>
                      <span className="shrink-0 font-body text-sm font-medium tabular-nums">
                        {ed.price}
                      </span>
                    </div>
                    <div
                      className={
                        active
                          ? "mt-2 font-body text-xs leading-4 text-[#faf8f4]/80"
                          : "mt-2 font-body text-xs leading-4 text-[#45433e]"
                      }
                    >
                      {ed.specs}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 space-y-1.5">
              <p className="font-body text-sm leading-6 text-[#45433e]">
                {cleanEditorialText(currentEdition.note)}
              </p>
              <p className="font-body text-xs leading-4 text-[#6e6a62] tabular-nums">
                {currentEdition.isbn.startsWith("979")
                  ? `ISBN ${currentEdition.isbn}`
                  : currentEdition.isbn}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {currentEdition.amazonUrl ? (
                <a
                  href={currentEdition.amazonUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="win-btn-gold px-5 py-2.5 text-sm font-semibold"
                >
                  Order {currentEdition.label} ({currentEdition.price}) ↗
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => jumpTo("bonus-gate")}
                  className="win-btn-gold px-5 py-2.5 text-sm font-semibold"
                >
                  Get Amazon Launch Alert + Free Chapter ↓
                </button>
              )}
              <Link href="/bonus" className="win-btn px-4 py-2.5 text-xs font-medium sm:text-sm">
                Open Bonus Cookbook →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Reader Bonus Bundle Gate */}
      <section id="bonus-gate" className="w-full max-w-[1360px] px-5 py-8 sm:px-8 xl:px-10">
        <div className="win-window overflow-hidden">
          <div className="win-titlebar">
            <span>Free Reader Bonus · Chapter 4 PDF + Recipes</span>
          </div>
          <div className="bg-[#faf8f4] p-6 sm:p-8">
            <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12">
              <div className="md:col-span-7">
                <h2 className="editorial-h2 text-[#141413]">
                  Chapter 4 (&ldquo;Coffee&rdquo;) + Companion Cookbook
                </h2>
                <p className="mt-2.5 max-w-[60ch] font-body text-sm leading-6 text-[#45433e] sm:text-base">
                  Read Chapter 4 as a print PDF today, browse {RECIPE_COUNT} recipes and kitchen tips
                  online, and receive the {currentEdition.label.toLowerCase()} launch link as soon
                  as it goes live.
                </p>

                {status !== "done" ? (
                  <form onSubmit={handleBonusSubmit} className="mt-5">
                    <div className="flex flex-col gap-2.5 sm:flex-row">
                      <label htmlFor="wiki-book-email" className="sr-only">
                        Email address
                      </label>
                      <input
                        id="wiki-book-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@email.com"
                        className="win-sunken h-11 w-full min-w-0 sm:flex-1 px-4 font-body text-sm text-[#141413] placeholder:text-[#6e6a62]"
                      />
                      <button
                        type="submit"
                        disabled={status === "submitting"}
                        className="win-btn-navy h-11 px-6 font-body text-sm font-semibold whitespace-nowrap"
                      >
                        {status === "submitting" ? "Unlocking..." : "Unlock Free Bonus"}
                      </button>
                    </div>
                    {status === "error" && feedback ? (
                      <p className="mt-2 font-body text-xs text-[#dc2626]">{feedback}</p>
                    ) : null}
                  </form>
                ) : (
                  <div className="mt-5 space-y-3">
                    <p className="font-body text-sm font-medium text-[#141413]">{feedback}</p>
                    <div className="flex flex-wrap items-center gap-3">
                      <a
                        href={BOOK_META.samplePdfUrl}
                        download="The-Ray-Peat-Diet-Chapter-4-Coffee.pdf"
                        className="win-btn-navy px-5 py-2.5 font-body text-sm font-semibold"
                      >
                        Download Chapter 4 PDF ↓
                      </a>
                      <Link
                        href="/bonus"
                        className="win-btn-gold px-5 py-2.5 font-body text-sm font-semibold"
                      >
                        Open Companion Cookbook →
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              <div className="md:col-span-5">
                <img
                  src="/book/spread-coffee.jpg"
                  alt="Pages 90 and 91 from Chapter 4 Coffee"
                  className="w-full object-contain shadow-[0_12px_32px_-12px_rgba(20,20,19,0.18)]"
                />
                <p className="mt-2 text-center font-body text-xs leading-4 text-[#6e6a62]">
                  Pages 90-91 from the First Edition interior
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Complete Table of Contents */}
      <section className="w-full max-w-[1360px] px-5 pt-8 pb-8 sm:px-8 xl:px-10">
        <div>
          <h2 className="editorial-h2 text-[#141413]">Inside the Book</h2>
          <p className="editorial-prose mt-2">
            Thirteen thematic chapters assembled in Ray Peat&apos;s own words, with twelve kitchen
            cards and numbered source notes tracing every passage.
          </p>
        </div>

        <div className="mt-8 space-y-8">
          {BOOK_PARTS.map((part) => (
            <div key={part.partLabel}>
              <div className="font-body text-xs font-semibold uppercase tracking-widest leading-4 text-[#6e6a62]">
                {part.partLabel} · {part.title}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {part.chapters.map((ch) => (
                  <div
                    key={ch.number}
                    className="win-panel flex flex-col justify-between p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 font-body text-xs text-[#6e6a62] tabular-nums">
                        <span>{ch.number}</span>
                        <span>p. {ch.page}</span>
                      </div>
                      <div className="mt-1 font-serif text-lg font-medium leading-6 text-[#141413]">
                        {ch.title}
                      </div>
                      <p className="mt-1.5 font-body text-xs leading-5 text-[#45433e]">
                        {cleanEditorialText(ch.summary)}
                      </p>
                    </div>
                    {ch.freeSample ? (
                      <div className="mt-3 pt-1">
                        <button
                          type="button"
                          onClick={() => jumpTo("bonus-gate")}
                          className="win-btn px-2.5 py-1 text-xs font-medium text-[#1d3557]"
                        >
                          Free Chapter 4 PDF ↓
                        </button>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </EditorialShell>
  );
}
