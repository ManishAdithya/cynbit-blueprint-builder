import { z } from "zod";

/** The questions, their options, and the one schema that validates answers everywhere. */

export const GOALS = {
  website: { label: "A business website", hint: "Show who you are and get enquiries" },
  store: { label: "An online store", hint: "Sell products and take payments" },
  webapp: { label: "A custom web app", hint: "A portal, dashboard or SaaS product" },
  ai: { label: "AI or automation", hint: "Take repetitive work off your team" },
  growth: { label: "More traffic and leads", hint: "SEO, ads and landing pages" },
  cloud: { label: "Cloud or legacy systems", hint: "Migrate, modernise or scale" },
} as const;

export const NEEDS = {
  analytics: { label: "See visitor numbers", hint: "Analytics" },
  cms: { label: "Edit pages or a blog yourself", hint: "CMS" },
  integrations: { label: "Connect a tool you use", hint: "CRM, booking, email" },
  seo: { label: "Compete hard on Google", hint: "Advanced SEO" },
  animations: { label: "Rich motion and animation", hint: "Advanced animations" },
  payments: { label: "Take online payments", hint: "Payment gateway" },
  whatsapp: { label: "Automatic WhatsApp replies", hint: "WhatsApp automation" },
  api: { label: "Connect a custom system", hint: "Advanced API integration" },
} as const;

export const FOCUS = {
  agents: { goal: "ai", label: "An agent that handles leads or support" },
  documents: { goal: "ai", label: "Less manual data entry and paperwork" },
  voice: { goal: "ai", label: "A voice agent for calls" },
  stack: { goal: "ai", label: "AI inside tools we already use" },
  search: { goal: "growth", label: "Rank higher on search" },
  ads: { goal: "growth", label: "Google and Meta ads" },
  crm: { goal: "growth", label: "CRM and follow-up automation" },
  funnel: { goal: "growth", label: "Landing pages that convert better" },
  infrastructure: { goal: "cloud", label: "Set up AWS or Azure" },
  legacy: { goal: "cloud", label: "Replace or modernise an old system" },
  backend: { goal: "cloud", label: "Make a backend faster and more reliable" },
} as const;

export const STARTING = {
  new: "Starting fresh",
  replace: "Replacing an existing site",
  migrate: "Moving existing content across",
} as const;

export const UPKEEP = {
  none: { label: "We'll look after it", plan: null },
  basic: { label: "Just keep it safe and online", plan: "basic" },
  growth: { label: "Small updates now and then", plan: "growth" },
  priority: { label: "Regular changes, quick help", plan: "priority" },
} as const;

export const TIMING = {
  soon: "As soon as possible",
  quarter: "In the next 1 to 3 months",
  flexible: "Flexible, still planning",
} as const;

export type Goal = keyof typeof GOALS;
export type Need = keyof typeof NEEDS;
export type Focus = keyof typeof FOCUS;

const keys = <T extends object>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];

/** Which extras make sense to ask about. The rest are already in the package. */
export const NEEDS_BY_GOAL: Record<Goal, Need[]> = {
  website: ["analytics", "cms", "integrations", "seo", "animations", "payments", "whatsapp", "api"],
  store: ["cms", "whatsapp", "api"],
  webapp: ["payments", "whatsapp"],
  ai: [],
  growth: [],
  cloud: [],
};

export const MAX_PAGES = 20;

export const answersSchema = z
  .object({
    goal: z.enum(keys(GOALS)),
    pages: z.number().int().min(1).max(MAX_PAGES).default(3),
    products: z.enum(["upto25", "over25"]).default("upto25"),
    needs: z.array(z.enum(keys(NEEDS))).max(20).default([]),
    focus: z.array(z.enum(keys(FOCUS))).max(20).default([]),
    starting: z.enum(keys(STARTING)).default("new"),
    upkeep: z.enum(keys(UPKEEP)).default("none"),
    timing: z.enum(keys(TIMING)).default("quarter"),
  })
  // Answers left over from a previously chosen goal must never affect the price.
  .transform((a) => ({
    ...a,
    needs: NEEDS_BY_GOAL[a.goal].filter((n) => a.needs.includes(n)),
    focus: keys(FOCUS).filter((f) => FOCUS[f].goal === a.goal && a.focus.includes(f)),
  }));

export type Answers = z.infer<typeof answersSchema>;

export const isPriced = (goal: Goal) => goal === "website" || goal === "store" || goal === "webapp";

/** Shareable link: answers only, and never anything about the person. */
export function toQuery(a: Answers): string {
  const q = new URLSearchParams({ goal: a.goal });
  if (a.goal === "website") q.set("pages", String(a.pages));
  if (a.goal === "store") q.set("products", a.products);
  if (a.needs.length) q.set("needs", a.needs.join("."));
  if (a.focus.length) q.set("focus", a.focus.join("."));
  if (isPriced(a.goal)) {
    q.set("starting", a.starting);
    q.set("upkeep", a.upkeep);
  }
  q.set("timing", a.timing);
  return q.toString();
}

/** Returns null for a missing or tampered link so the builder simply starts empty. */
export function fromQuery(query: string): Answers | null {
  const q = new URLSearchParams(query);
  const list = (k: string) => q.get(k)?.split(".").filter(Boolean);
  const result = answersSchema.safeParse({
    goal: q.get("goal"),
    pages: q.has("pages") ? Number(q.get("pages")) : undefined,
    products: q.get("products") ?? undefined,
    needs: list("needs"),
    focus: list("focus"),
    starting: q.get("starting") ?? undefined,
    upkeep: q.get("upkeep") ?? undefined,
    timing: q.get("timing") ?? undefined,
  });
  return result.success ? result.data : null;
}
