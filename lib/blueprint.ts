import { FOCUS, GOALS, NEEDS, STARTING, TIMING, isPriced, type Answers, type Goal } from "./answers";
import {
  ADD_ONS,
  CARE_PLANS,
  LAUNCH_OFFER_ENDS,
  MILESTONES,
  PACKAGES,
  STORE_PRODUCT_LIMIT,
  type AddOn,
  type PackageId,
} from "./catalogue";

export interface LineItem {
  name: string;
  low: number;
  high: number;
  openEnded: boolean;
}

export interface Option {
  id: PackageId;
  name: string;
  summary: string;
  items: LineItem[];
  /** Parts Cynbit only prices on request. They are listed, not hidden in the total. */
  customQuote: string[];
  low: number;
  high: number;
  /** True when any part is published as "onwards" or "+". */
  openEnded: boolean;
}

export interface Rejected {
  id: PackageId;
  name: string;
  reason: string;
}

export interface Blueprint {
  goal: Goal;
  /** Null for services without a published price. */
  recommended: Option | null;
  alternatives: Option[];
  rejected: Rejected[];
  why: string;
  offerActive: boolean;
  regularPrice: number | null;
  milestones: { label: string; percent: number; low: number; high: number }[];
  care: { name: string; monthly: number; summary: string } | null;
  caseStudies: { client: string; title: string; url: string }[];
}

const CASE = "https://cynbit.in/case-studies/";
const CASE_STUDIES: Record<Goal, Blueprint["caseStudies"]> = {
  website: [],
  store: [
    { client: "EliteVogue", title: "Headless commerce for global fashion", url: CASE + "fashion-headless-commerce" },
    { client: "Urban Wardrobe", title: "AR virtual try-on", url: CASE + "urban-wardrobe-ar-integration" },
  ],
  webapp: [
    { client: "Evento", title: "Scaling real-time ticketing", url: CASE + "evento-ticketing-scalability" },
    { client: "Sofiasa", title: "Modernising a legacy ERP", url: CASE + "sofiasa-erp-modernization" },
  ],
  ai: [
    { client: "WizHealth", title: "AI diagnostic triage", url: CASE + "wizhealth-ai-diagnostic" },
    { client: "EContentPrep", title: "AI-driven adaptive learning", url: CASE + "econtentprep-adaptive-learning" },
  ],
  growth: [
    { client: "TrendMart", title: "Hyper-local SEO for a retail chain", url: CASE + "retail-seo-growth" },
    { client: "Marketing Addict", title: "AI-powered campaign optimisation", url: CASE + "marketing-addict-ai-optimization" },
  ],
  cloud: [
    { client: "CarePlus Health", title: "Moving health data to the cloud", url: CASE + "healthcare-cloud-migration" },
    { client: "Cloudy Tales", title: "Real-time collaborative engine", url: CASE + "cloudy-tales-collaboration" },
  ],
};

const line = (addOn: AddOn, count = 1): LineItem => ({
  name: count > 1 ? `${addOn.name} × ${count}` : addOn.name,
  low: addOn.low * count,
  high: addOn.high * count,
  openEnded: addOn.openEnded ?? false,
});

/** Why a package cannot meet the needs. These features are not sold as add-ons. */
function blocker(id: PackageId, a: Answers): string | null {
  if (id === "launch" && a.needs.includes("analytics")) return "Does not include analytics";
  if (id === "launch" && a.needs.includes("integrations")) return "Does not include tool integrations";
  if ((id === "launch" || id === "business") && a.needs.includes("seo")) return "Only includes basic SEO";
  if ((id === "launch" || id === "business") && a.needs.includes("animations"))
    return "Does not include advanced animations";
  return null;
}

function buildOption(id: PackageId, a: Answers, offerActive: boolean): Option {
  const pkg = PACKAGES[id];
  const price = offerActive ? pkg.launchPrice : pkg.regularPrice;
  const items: LineItem[] = [{ name: pkg.name, low: price, high: price, openEnded: pkg.openEnded ?? false }];
  const customQuote: string[] = [];

  if (pkg.pages && a.goal === "website" && a.pages > pkg.pages) items.push(line(ADD_ONS.page, a.pages - pkg.pages));
  if (a.needs.includes("cms") && id !== "pro") items.push(line(ADD_ONS.cms));
  if (a.needs.includes("payments")) items.push(line(ADD_ONS.payments));
  if (a.needs.includes("whatsapp")) items.push(line(ADD_ONS.whatsapp));
  if (a.starting === "migrate") items.push(line(ADD_ONS.migration));
  if (a.needs.includes("api")) customQuote.push("Advanced API integration");
  if (id === "store" && a.products === "over25") customQuote.push(`Catalogue beyond ${STORE_PRODUCT_LIMIT} products`);

  return {
    id,
    name: pkg.name,
    summary: pkg.summary,
    items,
    customQuote,
    low: items.reduce((sum, i) => sum + i.low, 0),
    high: items.reduce((sum, i) => sum + i.high, 0),
    openEnded: items.some((i) => i.openEnded),
  };
}

/** Splits a total 50/30/20. The last milestone takes the rounding so the parts always add up. */
export function splitMilestones(low: number, high: number): Blueprint["milestones"] {
  const split = (total: number) => {
    const first = MILESTONES.slice(0, -1).map((m) => Math.round((total * m.percent) / 100));
    return [...first, total - first.reduce((s, n) => s + n, 0)];
  };
  const lows = split(low);
  const highs = split(high);
  return MILESTONES.map((m, i) => ({ ...m, low: lows[i], high: highs[i] }));
}

export function createBlueprint(a: Answers, now: Date): Blueprint {
  const offerActive = now.getTime() <= LAUNCH_OFFER_ENDS.getTime();
  const candidates: PackageId[] =
    a.goal === "website"
      ? ["launch", "business", "pro"]
      : a.goal === "store"
        ? ["store"]
        : a.goal === "webapp"
          ? ["webapp"]
          : [];

  const rejected: Rejected[] = [];
  const options: Option[] = [];
  for (const id of candidates) {
    const reason = blocker(id, a);
    if (reason) rejected.push({ id, name: PACKAGES[id].name, reason });
    else options.push(buildOption(id, a, offerActive));
  }

  // Compare worst cases, so a cheap base with many uncertain extras never wins by looking cheap.
  options.sort((x, y) => x.high - y.high || PACKAGES[y.id].launchPrice - PACKAGES[x.id].launchPrice);
  const [recommended = null, ...alternatives] = options;
  const plan = isPriced(a.goal) && a.upkeep !== "none" ? CARE_PLANS[a.upkeep] : null;

  return {
    goal: a.goal,
    recommended,
    alternatives,
    rejected,
    why: explain(a, recommended, alternatives, rejected),
    offerActive,
    regularPrice: recommended && offerActive ? PACKAGES[recommended.id].regularPrice : null,
    milestones: recommended ? splitMilestones(recommended.low, recommended.high) : [],
    care: plan,
    caseStudies: CASE_STUDIES[a.goal],
  };
}

function explain(a: Answers, pick: Option | null, others: Option[], rejected: Rejected[]): string {
  if (!pick) return "Cynbit doesn't publish prices for this work, so the team scopes it with you on a call.";
  if (a.goal === "store") return "Cart, checkout, payments and order management are already part of this package.";
  if (a.goal === "webapp") return "Logins, a database, an admin dashboard and APIs are already part of this package.";
  const maybeCheaper = others.find((o) => o.low < pick.low);
  if (maybeCheaper) {
    return `Covers everything you picked at a steadier price. ${maybeCheaper.name} could start lower, but extra pages could take it to ${formatRange({ low: maybeCheaper.high, high: maybeCheaper.high, openEnded: maybeCheaper.openEnded })}.`;
  }
  if (others.length) return "The lowest total that covers everything you picked, extras included.";
  if (rejected.length) return "The only package that covers everything you picked.";
  return "Covers everything you picked.";
}

const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

export function formatRange(r: { low: number; high: number; openEnded?: boolean }): string {
  const text = r.low === r.high ? rupees.format(r.low) : `${rupees.format(r.low)}–${rupees.format(r.high)}`;
  return r.openEnded ? `${text}+` : text;
}

/** The scope in plain words, used in the summary and in the brief. */
export function describeScope(a: Answers): string[] {
  const out: string[] = [];
  if (a.goal === "website") out.push(`${a.pages} ${a.pages === 1 ? "page" : "pages"}`);
  if (a.goal === "store") out.push(a.products === "upto25" ? "Up to 25 products" : "More than 25 products");
  out.push(...a.needs.map((n) => NEEDS[n].hint), ...a.focus.map((f) => FOCUS[f].label));
  if (isPriced(a.goal)) out.push(STARTING[a.starting]);
  return out;
}

/** What the sales team receives: everything needed to prepare for the first call. */
export function writeBrief(a: Answers, b: Blueprint, note = ""): string {
  const out = [`Project: ${GOALS[a.goal].label}`, `Timing: ${TIMING[a.timing]}`, "", "Scope"];
  const scope = describeScope(a);
  out.push(...(scope.length ? scope : ["To be discussed"]).map((s) => `- ${s}`), "");
  if (note) out.push("Note from the client", note, "");

  if (b.recommended) {
    out.push(`Suggested package: ${b.recommended.name}`, b.why, "", "Estimate");
    out.push(...b.recommended.items.map((i) => `- ${i.name}: ${formatRange(i)}`));
    out.push(...b.recommended.customQuote.map((c) => `- ${c}: custom quote`));
    out.push(`Total: ${formatRange(b.recommended)}${b.recommended.customQuote.length ? " plus custom quote" : ""}`);
    if (b.care) out.push(`After launch: ${b.care.name}, ${rupees.format(b.care.monthly)} a month`);
    out.push("", "Payment stages");
    out.push(
      ...b.milestones.map(
        (m) => `- ${m.label} (${m.percent}%): ${formatRange({ ...m, openEnded: b.recommended!.openEnded })}`,
      ),
    );
    out.push("", "GST, domain and hosting are extra. Cynbit confirms the final quote after reviewing the scope.");
  } else {
    out.push("Estimate: custom quote", b.why);
  }
  return out.join("\n");
}
