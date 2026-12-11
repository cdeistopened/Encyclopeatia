export interface WikiCategoryMeta {
  key: string;
  label: string;
  desc: string;
}

export const WIKI_CATEGORIES: WikiCategoryMeta[] = [
  {
    key: "substances",
    label: "Substances",
    desc: "Foods, fats, vitamins, minerals, hormones, and compounds.",
  },
  {
    key: "concepts",
    label: "Concepts",
    desc: "Bioenergetics, stress, cellular energy, and structure.",
  },
  {
    key: "conditions",
    label: "Conditions",
    desc: "Common health states read through cellular metabolism.",
  },
  {
    key: "mechanisms",
    label: "Mechanisms",
    desc: "Pathways and physiological processes.",
  },
  {
    key: "people",
    label: "People",
    desc: "Researchers Peat built on: Barnes, Ling, Warburg, Selye.",
  },
  {
    key: "protocols",
    label: "Protocols",
    desc: "Practical frameworks and dietary adjustments.",
  },
  {
    key: "practices",
    label: "Practices",
    desc: "Daily habits: light, temperature, pulse, and sleep.",
  },
  {
    key: "articles",
    label: "Articles",
    desc: "Longer thematic syntheses across the archive.",
  },
];

export const SUBSTANCE_SUBFOLDERS = [
  { key: "foods", label: "Foods" },
  { key: "hormones", label: "Hormones" },
  { key: "fats", label: "Fats" },
  { key: "drugs", label: "Drugs" },
  { key: "minerals", label: "Minerals" },
  { key: "vitamins", label: "Vitamins" },
  { key: "beverages", label: "Beverages" },
  { key: "amino-acids", label: "Amino Acids" },
] as const;

export const ALL_SHOWS = [
  "Ask the Herb Doctor",
  "Generative Energy",
  "Politics and Science",
  "One Radio Network",
  "EastWest Healing",
  "Jodellefit",
  "Butter Living Podcast",
  "ELUV",
  "Its Rainmaking Time",
  "Source Nutritional Show",
  "Voice of America",
  "World Puja",
  "Other",
] as const;

export const TOP_SHOWS = ALL_SHOWS.slice(0, 5);

export function formatTopicLabel(key: string): string {
  return key
    .split("-")
    .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1) : part))
    .join(" ");
}

export function cleanTldrText(text?: string): string {
  if (!text) return "";
  return text
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, target, display) => display || target)
    .replace(/\s*—\s*/g, ": ")
    .replace(/–/g, "-")
    .replace(/\\+"/g, '"');
}

export function cleanTitleText(title: string): string {
  return title.replace(/\s*—\s*/g, ": ").replace(/–/g, "-");
}
