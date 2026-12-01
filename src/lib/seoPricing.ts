export const seoTiers = [
  {
    name: "Anchor", tagline: "Your local foundation", monthly: 450, buildFee: 500, firstMonth: 950,
    previous: "", featured: false, premium: false, blogs: 0, backlinks: 0, servicePages: 0,
    features: [
      "Google Business Profile optimization + profile lock",
      "Synced to 50+ directories (Apple Maps, Bing, MapQuest, in-vehicle navigation)",
      "Ongoing citation management",
      "Localized Google Business posts every 3 days (~10/mo)",
      "Monthly GBP photo drip from your own job photos",
      "Review reply management", "Local schema updates", "Monthly Map Pack rank grid report",
    ],
  },
  {
    name: "Builder SEO", tagline: "Targeted local growth", monthly: 850, buildFee: 500, firstMonth: 1350,
    previous: "Anchor", featured: false, premium: false, blogs: 2, backlinks: 3, servicePages: "As needed",
    features: [
      "Text message review request campaigns", "2 geo-relevant blog posts per month",
      "3+ niche & local backlinks per month", "Monthly Authority Signal Distribution",
      "On-page optimization + service area page content", "AI Overview visibility tracking",
    ],
  },
  {
    name: "Booster SEO", tagline: "Accelerated market reach", monthly: 1350, buildFee: 500, firstMonth: 1850,
    previous: "Builder", featured: true, premium: false, blogs: 4, backlinks: 6, servicePages: 1,
    features: [
      "4 geo-relevant blog posts per month", "1 new service area page per month",
      "6+ niche restoration backlinks per month", "One-time Authority Launch at onboarding",
      "Expanded on-page optimization",
    ],
  },
  {
    name: "Dominator SEO", tagline: "Total market domination", monthly: 2250, buildFee: 500, firstMonth: 2750,
    previous: "Booster", featured: false, premium: true, blogs: 8, backlinks: 12, servicePages: 2,
    features: [
      "8 geo-relevant blog posts per month (2/week)", "2 new service area pages per month",
      "12+ niche & high-authority local backlinks per month",
      "Quarterly AI Overview & brand entity optimization", "Elite on-page optimization",
    ],
  },
];

type ComparisonRow = { label: string; values: (string | boolean)[] };
export const seoComparisonGroups: { category: string; rows: ComparisonRow[] }[] = [
  { category: "Google Business Profile", rows: [
    { label: "GBP optimization + profile lock", values: [true, true, true, true] },
    { label: "50+ directory sync & citation management", values: [true, true, true, true] },
    { label: "Localized GBP posts (every 3 days)", values: [true, true, true, true] },
    { label: "Monthly photo drip", values: [true, true, true, true] },
    { label: "Local schema", values: [true, true, true, true] },
  ] },
  { category: "Reputation", rows: [
    { label: "Review reply management", values: [true, true, true, true] },
    { label: "Text message review campaigns", values: [false, true, true, true] },
  ] },
  { category: "Content", rows: [
    { label: "Geo-relevant blog posts / mo", values: seoTiers.map(t => t.blogs ? String(t.blogs) : false) },
    { label: "New service area pages / mo", values: seoTiers.map(t => t.servicePages ? String(t.servicePages) : false) },
    { label: "On-page optimization", values: [false, "Standard", "Expanded", "Elite"] },
  ] },
  { category: "Authority", rows: [
    { label: "Niche & local backlinks / mo", values: seoTiers.map(t => t.backlinks ? `${t.backlinks}+` : false) },
    { label: "Authority Signal Distribution", values: [false, "Monthly", "Monthly", "Monthly"] },
    { label: "Authority Launch (onboarding)", values: [false, false, true, true] },
    { label: "AI Overview & entity optimization", values: [false, false, false, "Quarterly"] },
  ] },
  { category: "Reporting", rows: [
    { label: "Monthly Map Pack rank grid", values: [true, true, true, true] },
    { label: "AI Overview visibility tracking", values: [false, true, true, true] },
  ] },
  { category: "Pricing", rows: [
    { label: "Build fee (one-time)", values: seoTiers.map(t => `$${t.buildFee.toLocaleString("en-US")}`) },
    { label: "Monthly", values: seoTiers.map(t => `$${t.monthly.toLocaleString("en-US")}`) },
  ] },
];