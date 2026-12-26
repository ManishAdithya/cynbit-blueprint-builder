/**
 * Every price here is copied from https://cynbit.in/website-development
 * (read on 26 December 2026). Nothing is estimated or invented: services that
 * Cynbit does not publish a price for are quoted as "custom", never guessed.
 */

export const PRICES_READ_ON = "2026-12-26";

/** Launch prices apply up to and including 31 January 2027, India time. */
export const LAUNCH_OFFER_ENDS = new Date("2027-01-31T23:59:59.999+05:30");

export type PackageId = "launch" | "business" | "pro" | "store" | "webapp";

export interface Package {
  id: PackageId;
  name: string;
  launchPrice: number;
  regularPrice: number;
  /** Published as "₹35,000+": the figure is a floor, not a quote. */
  openEnded?: boolean;
  pages?: number;
  summary: string;
}

export const PACKAGES: Record<PackageId, Package> = {
  launch: {
    id: "launch",
    name: "Launch Website",
    launchPrice: 4999,
    regularPrice: 9999,
    pages: 3,
    summary: "up to 3 pages, contact form, WhatsApp link and basic SEO.",
  },
  business: {
    id: "business",
    name: "Business Website",
    launchPrice: 9999,
    regularPrice: 17999,
    pages: 7,
    summary: "up to 7 pages, customised design, analytics and basic integrations.",
  },
  pro: {
    id: "pro",
    name: "Business Pro",
    launchPrice: 19999,
    regularPrice: 29999,
    pages: 12,
    summary: "up to 12 pages, CMS, advanced SEO, analytics and advanced animations.",
  },
  store: {
    id: "store",
    name: "E-commerce Website",
    launchPrice: 24999,
    regularPrice: 39999,
    summary: "up to 25 products, cart, checkout, payment gateway and order management.",
  },
  webapp: {
    id: "webapp",
    name: "Custom Web Application",
    launchPrice: 35000,
    regularPrice: 59999,
    openEnded: true,
    summary: "custom frontend and backend, database, logins, admin dashboard and APIs.",
  },
};

/** Products covered by the E-commerce package. */
export const STORE_PRODUCT_LIMIT = 25;

export interface AddOn {
  name: string;
  low: number;
  high: number;
  /** Published as "₹2,999 onwards". */
  openEnded?: boolean;
}

export const ADD_ONS = {
  page: { name: "Additional page", low: 750, high: 1500 },
  cms: { name: "Blog/CMS integration", low: 2999, high: 2999, openEnded: true },
  payments: { name: "Payment gateway integration", low: 2499, high: 2499, openEnded: true },
  whatsapp: { name: "WhatsApp automation", low: 2999, high: 2999, openEnded: true },
  migration: { name: "Website migration", low: 1999, high: 1999, openEnded: true },
} satisfies Record<string, AddOn>;

export const CARE_PLANS = {
  basic: { name: "Basic Care", monthly: 499, summary: "Backups and basic monitoring" },
  growth: { name: "Growth Care", monthly: 999, summary: "Updates, backups and minor changes" },
  priority: { name: "Priority Care", monthly: 1999, summary: "Priority support and maintenance" },
} as const;

export const MILESTONES = [
  { label: "Project confirmation", percent: 50 },
  { label: "Design approval", percent: 30 },
  { label: "Before final deployment", percent: 20 },
] as const;
