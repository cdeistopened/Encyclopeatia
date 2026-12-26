import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { EditorialShell } from "@/components/EditorialShell";
import { cleanTitleText, cleanTldrText } from "@/lib/navData";
import type { WikiArticle } from "@/lib/wikiContent";

function slugifyHeading(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function textOf(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (node && typeof node === "object" && "props" in node) {
    const props = (node as { props?: { children?: React.ReactNode } }).props;
    return textOf(props?.children);
  }
  return "";
}

function WikiLink({ href, children }: { href?: string; children?: React.ReactNode }) {
  if (!href) return <>{children}</>;
  const isEpisode =
    href.includes("-ask-the-herb-doctor-") ||
    href.includes("-eastwest-healing-") ||
    href.includes("-generative-energy-") ||
    href.includes("-one-radio-network-") ||
    href.includes("-politics-and-science-");
  if (isEpisode) {
    return (
      <Link href={`/episode/${href.replace("/wiki/", "")}`} className="wl wl-navy">
        {children}
      </Link>
    );
  }
  if (href.startsWith("/wiki/")) {
    return (
      <Link href={href} className="wl">
        {children}
      </Link>
    );
  }
  if (href.startsWith("http")) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className="wl">
        {children}
      </a>
    );
  }
  return (
    <a href={href} className="wl">
      {children}
    </a>
  );
}

function formatCategoryLabel(key: string): string {
  if (!key) return "Article";
  return key.charAt(0).toUpperCase() + key.slice(1);
}

export default function WikiArticleView({ article }: { article: WikiArticle }) {
  if (article.redirect) {
    const redirectSlug = article.redirect
      .replace(/\[\[|\]\]/g, "")
      .toLowerCase()
      .replace(/\s+/g, "-");
    return (
      <EditorialShell>
        <div className="w-full max-w-[1360px] px-5 py-12 sm:px-8 xl:px-10">
          <p className="editorial-prose">Redirecting to {article.redirect}...</p>
          <Link href={`/wiki/${redirectSlug}`} className="win-btn-navy mt-4 px-4 py-2 text-xs font-medium">
            Continue to article →
          </Link>
        </div>
      </EditorialShell>
    );
  }

  const categoryKey = article.slug.includes("/") ? article.slug.split("/")[0] : "";

  const bodyContent = article.content
    .replace(/^\s*#\s+.+\n+/, "")
    .replace(
      new RegExp(`^\\s*${article.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\n+`, "i"),
      ""
    );

  const toc = Array.from(article.content.matchAll(/^##\s+(.+)$/gm)).map((m) => ({
    text: m[1].replace(/[*_`]/g, "").trim(),
    id: slugifyHeading(m[1]),
  }));

  return (
    <EditorialShell>
      <article className="w-full max-w-[1360px] px-5 py-6 sm:px-8 sm:py-8 xl:px-10">
        <div className="flex flex-col gap-8 xl:flex-row xl:items-start xl:gap-10">
          {/* Main Reading Column */}
          <div className="min-w-0 flex-1 max-w-[74ch]">
            <nav aria-label="Breadcrumb" className="font-body text-xs text-[#6e6a62]">
              <Link href="/" className="hover:text-[#141413] hover:underline">
                Ray Peat Encyclopedia
              </Link>
              {categoryKey ? (
                <>
                  <span className="mx-2">/</span>
                  <Link
                    href={`/wiki/category/${categoryKey}`}
                    className="hover:text-[#141413] hover:underline"
                  >
                    {formatCategoryLabel(categoryKey)}
                  </Link>
                </>
              ) : null}
            </nav>

            <h1 className="editorial-h1 mt-4 text-[#141413]">{cleanTitleText(article.title)}</h1>

            {article.tldr ? (
              <div className="win-panel !bg-[#f0ece2] mt-5 p-4 font-body text-sm leading-6 text-[#2c2b28]">
                {cleanTldrText(article.tldr)}
              </div>
            ) : null}

            {article.aliases && article.aliases.length > 0 ? (
              <p className="mt-3 font-body text-xs leading-5 text-[#6e6a62]">
                Also known as: {article.aliases.join(", ")}
              </p>
            ) : null}

            <div className="article-body prose mt-8">
              <ReactMarkdown
                components={{
                  a: ({ href, children }) => <WikiLink href={href}>{children}</WikiLink>,
                  h2: ({ children }) => {
                    const t = textOf(children);
                    return <h2 id={slugifyHeading(t)}>{children}</h2>;
                  },
                  h3: ({ children }) => <h3 id={slugifyHeading(textOf(children))}>{children}</h3>,
                }}
              >
                {bodyContent}
              </ReactMarkdown>
            </div>
          </div>

          {/* Sticky Right Rail: On This Page + Quick Tools */}
          <aside className="w-full shrink-0 xl:sticky xl:top-20 xl:w-64 space-y-4">
            {toc.length > 0 ? (
              <nav aria-label="On this page" className="win-panel p-4 space-y-2.5">
                <div className="font-body text-xs font-semibold uppercase tracking-wider text-[#6e6a62]">
                  On this page
                </div>
                <ul className="space-y-1.5 font-body text-xs leading-5 text-[#45433e]">
                  {toc.map((h) => (
                    <li key={h.id}>
                      <a
                        href={`#${h.id}`}
                        className="block py-0.5 hover:text-[#1d3557] hover:underline underline-offset-4"
                      >
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            ) : null}

            <div className="win-panel !bg-[#f0ece2] p-4 space-y-3 font-body text-xs text-[#45433e]">
              <div className="space-y-1">
                <div>
                  <span className="text-[#6e6a62]">Category: </span>
                  <Link
                    href={categoryKey ? `/wiki/category/${categoryKey}` : "/"}
                    className="font-semibold text-[#1d3557] hover:underline"
                  >
                    {formatCategoryLabel(article.category || categoryKey)}
                  </Link>
                </div>
                <div>
                  <span className="text-[#6e6a62]">Status: </span>
                  <span className="font-medium text-[#141413]">
                    {article.explored ? "Reviewed" : "Draft synthesis"}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 border-t border-[#d6d0c4] pt-2.5">
                <Link href="/ask" className="win-btn w-full justify-start px-3 py-1.5 text-xs font-medium">
                  Ask Peat Mail →
                </Link>
                <Link href="/bonus" className="win-btn w-full justify-start px-3 py-1.5 text-xs font-medium">
                  Free Recipes + Chapter 4
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </article>
    </EditorialShell>
  );
}
