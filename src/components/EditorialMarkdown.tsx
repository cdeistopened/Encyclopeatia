import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { cleanEditorialText, recipeArticles } from "@/lib/recipesData";

const RECIPE_ARTICLE_IDS = new Set(recipeArticles.map((a) => a.id));

type Segment =
  | { type: "markdown"; content: string }
  | { type: "table"; headers: string[]; rows: string[][] };

function parseSegments(raw: string): Segment[] {
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  const segments: Segment[] = [];
  let mdBuffer: string[] = [];
  let i = 0;

  function flushMd() {
    if (mdBuffer.length) {
      segments.push({ type: "markdown", content: mdBuffer.join("\n") });
      mdBuffer = [];
    }
  }

  while (i < lines.length) {
    const line = lines[i];
    const next = lines[i + 1];
    if (
      line.trim().startsWith("|") &&
      next &&
      /^\s*\|[\s:-]+\|/.test(next.trim())
    ) {
      flushMd();
      const splitRow = (rowLine: string) =>
        rowLine
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((c) => cleanEditorialText(c.trim()));

      const headers = splitRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      segments.push({ type: "table", headers, rows });
      continue;
    }
    mdBuffer.push(line);
    i++;
  }
  flushMd();
  return segments;
}

function normalizeWikiHref(
  href: string | undefined,
  linkLabel: string
): { internal: boolean; href: string } {
  if (!href) return { internal: false, href: "#" };
  let resolved = href;
  if (resolved.startsWith("https://raypeat.wiki")) {
    resolved = resolved.replace("https://raypeat.wiki", "") || "/";
  } else if (resolved.startsWith("http://raypeat.wiki")) {
    resolved = resolved.replace("http://raypeat.wiki", "") || "/";
  }

  // Upgrade unresolved /wiki fallback links when the anchor text matches a recipe article id
  const normalizedLabel = linkLabel.trim().toLowerCase().replace(/:$/, "");
  if (resolved === "/wiki" && RECIPE_ARTICLE_IDS.has(normalizedLabel)) {
    return { internal: true, href: `/recipes/${normalizedLabel}` };
  }

  if (resolved.startsWith("/")) {
    return { internal: true, href: resolved };
  }
  return { internal: false, href: resolved };
}

export function EditorialMarkdown({ children }: { children: string }) {
  const cleaned = cleanEditorialText(children);
  const segments = parseSegments(cleaned);

  return (
    <div className="space-y-6">
      {segments.map((seg, idx) => {
        if (seg.type === "table") {
          return (
            <div key={idx} className="overflow-x-auto rounded-xl bg-[#f2eee6] p-4">
              <table className="w-full border-collapse text-left font-body text-sm leading-6">
                <thead>
                  <tr>
                    {seg.headers.map((h, hi) => (
                      <th key={hi} className="pb-2 pr-4 font-semibold text-[#141413]">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {seg.rows.map((row, ri) => (
                    <tr key={ri}>
                      {row.map((cell, ci) => (
                        <td key={ci} className="py-1.5 pr-4 align-top text-[#45433e]">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        return (
          <ReactMarkdown
            key={idx}
            components={{
              h1: () => null,
              h2: ({ children }) => (
                <h2 className="editorial-h3 pt-6 text-[#141413]">{children}</h2>
              ),
              h3: ({ children }) => (
                <h3 className="pt-4 font-serif text-lg font-medium leading-7 text-[#141413]">
                  {children}
                </h3>
              ),
              p: ({ children }) => (
                <p className="editorial-prose mt-4">{children}</p>
              ),
              ul: ({ children }) => (
                <ul className="mt-4 max-w-[60ch] list-disc space-y-2 pl-5 font-body text-base leading-6 text-[#45433e]">
                  {children}
                </ul>
              ),
              ol: ({ children }) => (
                <ol className="mt-4 max-w-[60ch] list-decimal space-y-2 pl-5 font-body text-base leading-6 text-[#45433e]">
                  {children}
                </ol>
              ),
              li: ({ children }) => <li>{children}</li>,
              strong: ({ children }) => (
                <strong className="font-semibold text-[#141413]">{children}</strong>
              ),
              em: ({ children }) => <em className="font-serif italic">{children}</em>,
              blockquote: ({ children }) => (
                <blockquote className="my-6 max-w-[58ch] rounded-xl bg-[#f2eee6] p-5 font-serif text-lg italic leading-7 text-[#141413]">
                  {children}
                </blockquote>
              ),
              a: ({ href, children }) => {
                const labelText =
                  typeof children === "string"
                    ? children
                    : Array.isArray(children)
                      ? children.map((c) => (typeof c === "string" ? c : "")).join("")
                      : "";
                const resolved = normalizeWikiHref(href, labelText);
                if (resolved.internal) {
                  return (
                    <Link
                      href={resolved.href}
                      className="font-medium text-[#141413] underline underline-offset-4 hover:opacity-70"
                    >
                      {children}
                    </Link>
                  );
                }
                return (
                  <a
                    href={resolved.href}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[#141413] underline underline-offset-4 hover:opacity-70"
                  >
                    {children} ↗
                  </a>
                );
              },
              hr: () => <div className="py-4" aria-hidden="true" />,
            }}
          >
            {seg.content}
          </ReactMarkdown>
        );
      })}
    </div>
  );
}
