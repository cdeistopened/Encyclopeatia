import type { Metadata } from "next";

const ASK_TITLE = "Ask Peat Mail";
const ASK_DESC =
  "Ask physiological and dietary questions synthesized from Ray Peat's interviews, newsletters, and articles with clickable primary source citations.";

export const metadata: Metadata = {
  title: ASK_TITLE,
  description: ASK_DESC,
  alternates: {
    canonical: "/ask",
  },
  openGraph: {
    type: "website",
    title: ASK_TITLE,
    description: ASK_DESC,
    url: "https://raypeat.wiki/ask",
    images: ["/book/cover-front.jpg"],
  },
};

export default function AskLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}
