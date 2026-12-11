export interface BookEdition {
  id: "paperback" | "hardcover" | "kindle";
  label: string;
  price: string;
  isbn: string;
  specs: string;
  note: string;
  amazonUrl: string | null;
}

export interface BookChapter {
  number: string;
  title: string;
  page: number;
  summary: string;
  freeSample?: boolean;
}

export interface BookPart {
  partLabel: string;
  title: string;
  chapters: BookChapter[];
}

export const BOOK_META = {
  title: "The Elusive Quest for the Ray Peat Diet",
  shortTitle: "The Ray Peat Diet",
  subtitle: "A Guide to Food, Energy, and Vitality in His Own Words",
  subjectLine: "Raymond Peat, PhD (1936-2022)",
  editionLabel: "First Edition · 2026",
  pages: 348,
  chapters: 13,
  parts: 3,
  endnotes: 346,
  qas: 214,
  trim: "6 × 9 in",
  samplePdfUrl: "/book/sample-chapter-coffee.pdf",
  wikiUrl: "/",
  bonusUrl: "/bonus",
  agencyUrl: "https://creativeintel.agency",
  primarySourceUrl: "https://raypeat.com",
  askEmail: "askray@raypeat.wiki",
} as const;

export const BOOK_EDITIONS: BookEdition[] = [
  {
    id: "paperback",
    label: "Trade Paperback",
    price: "$24.95",
    isbn: "979-8-16596-400-8",
    specs: "348 pages · 6 × 9 in · Cream paper · Matte wrap",
    note: "Full Q&A text, twelve kitchen cards, six aisle guides, and 346 primary-source notes.",
    amazonUrl: null,
  },
  {
    id: "hardcover",
    label: "Deluxe Hardcover",
    price: "$34.95",
    isbn: "979-8-16596-457-2",
    specs: "348 pages · 6 × 9 in · Case laminate · Cream paper",
    note: "Collector sewn-style binding built for kitchen and desk reference.",
    amazonUrl: null,
  },
  {
    id: "kindle",
    label: "Kindle Digital Edition",
    price: "$9.99",
    isbn: "Digital Release",
    specs: "Reflowable eBook · Clickable endnotes",
    note: "Instant cross-referenced navigation between Q&As and primary-source citations.",
    amazonUrl: null,
  },
];

export const BOOK_PARTS: BookPart[] = [
  {
    partLabel: "Front Matter",
    title: "Setting the Frame",
    chapters: [
      {
        number: "Preface",
        title: "The Elusive Quest for the Ray Peat Diet",
        page: 5,
        summary: "Why no fixed meal plan exists, and how fifty years of interviews and letters fit together.",
      },
    ],
  },
  {
    partLabel: "Part I",
    title: "The Bioenergetic Perspective",
    chapters: [
      {
        number: "Ch. 1",
        title: "Everything Is Upside Down",
        page: 18,
        summary: "Blake College, livestock seed-oil fattening, cholesterol as shield, and why there is no dogma.",
      },
      {
        number: "Ch. 2",
        title: "Energy Creates Structure",
        page: 39,
        summary: "ATP vs. water structure, why rest costs energy, CO2 vs. lactic acid, altitude, and collagen.",
      },
      {
        number: "Ch. 3",
        title: "Hormones and the Stress System",
        page: 64,
        summary: "Thyroid as master organizer, T4 monotherapy traps, serotonin/cortisol, and learned helplessness.",
      },
    ],
  },
  {
    partLabel: "Part II",
    title: "The Daily Plate",
    chapters: [
      {
        number: "Ch. 4",
        title: "Coffee",
        page: 90,
        summary: "Why caffeine is a food and thyroid ally, breakfast pairings, magnesium, and brewing without toxins.",
        freeSample: true,
      },
      {
        number: "Ch. 5",
        title: "Sugar, Fruit, and Honey",
        page: 105,
        summary: "Why cells oxidize fructose smoothly, the Randle cycle, orange juice, and the bedtime fuel habit.",
      },
      {
        number: "Ch. 6",
        title: "Milk, Cheese, and Ice Cream",
        page: 131,
        summary: "The rumen PUFA filter, calcium suppression of PTH, lactase induction, and eggshell calcium.",
      },
      {
        number: "Ch. 7",
        title: "Fats, Oils, and Eggs",
        page: 156,
        summary: "Butter, coconut oil, and yolks vs. industrial seed oils, fish oil oxidation, and the 4-year turnover.",
      },
      {
        number: "Ch. 8",
        title: "Protein, Broth, and Shellfish",
        page: 182,
        summary: "Balancing muscle meats with glycine/gelatin, nose-to-tail amino ratios, liver, and oysters.",
      },
      {
        number: "Ch. 9",
        title: "Roots, Greens, Grains, and Salt",
        page: 206,
        summary: "Daily raw carrot salad for gut endotoxin, potatoes and nixtamalized corn, salt, and aldosterone.",
      },
    ],
  },
  {
    partLabel: "Part III",
    title: "Beyond the Plate",
    chapters: [
      {
        number: "Ch. 10",
        title: "Thyroid and the Protective Toolkit",
        page: 231,
        summary: "Natural desiccated vs. Cytomel/T3 dosing, progesterone, pregnenolone, aspirin, vitamin K, cascara.",
      },
      {
        number: "Ch. 11",
        title: "Exercise, Light, Sleep, and the Stress Trap",
        page: 259,
        summary: "Concentric lifting over marathon stress, bright light against darkness, CO2, and deep sleep.",
      },
      {
        number: "Ch. 12",
        title: "Fertility, Skin, Weight, and Common Problems",
        page: 278,
        summary: "Slow-burn fat loss, estrogen dominance, PMS, pregnancy, UV vs. PUFA skin damage, headaches.",
      },
      {
        number: "Ch. 13",
        title: "Reading Your Body and the Turnaround",
        page: 295,
        summary: "Measuring pulse (~85 bpm) and waking temperature, decoding TSH/free fatty acids, novelty.",
      },
    ],
  },
  {
    partLabel: "Back Matter",
    title: "Trace Every Passage",
    chapters: [
      {
        number: "Notes",
        title: "Sources & Chapter Notes",
        page: 314,
        summary: "Full numbered apparatus tying every interview clip, newsletter, and email back to exact source lines.",
      },
    ],
  },
];
