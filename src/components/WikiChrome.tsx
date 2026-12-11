"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ASK_EMAIL, PRIMARY_SOURCE_URL } from "@/lib/constants";

type Active = "home" | "wiki" | "sources" | "ask" | "methodology";

export function WikiNav({ active, right }: { active?: Active; right?: ReactNode }) {
  const links = [
    { href: "/", label: "Encyclopedia", isActive: active === "home" || active === "wiki" },
    { href: "/podcasts", label: "Interviews", isActive: active === "sources" },
    { href: "/ask", label: "Ask", isActive: active === "ask" },
    { href: "/book", label: "Book", isActive: false },
    { href: "/bonus", label: "Recipes", isActive: false },
  ];

  return (
    <header className="sticky top-0 z-30 bg-[#faf8f4]/92 backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-[960px] items-center justify-between gap-6 px-6 sm:px-10">
        <Link href="/" className="font-serif text-xl font-medium tracking-tight text-[#141413]">
          Ray Peat Wiki
        </Link>

        <div className="flex items-center gap-6">
          <nav className="hidden items-center gap-6 md:flex">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={
                  l.isActive
                    ? "font-body text-sm font-semibold text-[#141413]"
                    : "font-body text-sm text-[#78746c] hover:text-[#141413]"
                }
              >
                {l.label}
              </Link>
            ))}
          </nav>
          {right}
        </div>
      </div>
    </header>
  );
}

export function WikiFooter() {
  return (
    <footer className="mt-20 bg-[#f2eee6]/60 py-12">
      <div className="mx-auto max-w-[960px] px-6 sm:px-10 space-y-6">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-body text-sm text-[#45433e]">
          <Link href="/" className="hover:text-[#141413]">Encyclopedia</Link>
          <Link href="/podcasts" className="hover:text-[#141413]">Interviews</Link>
          <Link href="/ask" className="hover:text-[#141413]">Ask</Link>
          <Link href="/book" className="hover:text-[#141413]">Book</Link>
          <Link href="/bonus" className="hover:text-[#141413]">Recipes</Link>
          <a href={PRIMARY_SOURCE_URL} target="_blank" rel="noopener noreferrer" className="hover:text-[#141413]">
            RayPeat.com ↗
          </a>
          <a href={`mailto:${ASK_EMAIL}`} className="hover:text-[#141413]">{ASK_EMAIL}</a>
        </div>
        <p className="max-w-[62ch] font-body text-xs leading-5 text-[#78746c]">
          Independent archive. Not affiliated with Raymond Peat (1936-2022) or his estate. Primary
          sources:{" "}
          <a href={PRIMARY_SOURCE_URL} target="_blank" rel="noopener noreferrer" className="underline">
            RayPeat.com
          </a>
          . Not medical advice.
        </p>
      </div>
    </footer>
  );
}
