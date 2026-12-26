import { describe, expect, it } from "vitest";
import { MAX_PAGES, NEEDS_BY_GOAL, answersSchema, fromQuery, toQuery, type Need } from "@/lib/answers";
import { createBlueprint, formatRange, splitMilestones, writeBrief } from "@/lib/blueprint";

const DURING_OFFER = new Date("2026-12-26T12:00:00+05:30");
const plan = (input: object, now = DURING_OFFER) => createBlueprint(answersSchema.parse(input), now);

describe("package choice", () => {
  it("picks Launch for a small, simple site", () => {
    const b = plan({ goal: "website", pages: 3 });
    expect(b.recommended).toMatchObject({ id: "launch", low: 4999, high: 4999, openEnded: false });
  });

  it("keeps Launch plus extra pages while that is cheaper than Business", () => {
    const b = plan({ goal: "website", pages: 5 });
    expect(b.recommended).toMatchObject({ id: "launch", low: 6499, high: 7999 });
  });

  it("moves to Business once extra pages could cost more", () => {
    // Launch + 4 pages is ₹7,999–₹10,999, so its worst case loses to a flat ₹9,999.
    expect(plan({ goal: "website", pages: 7 }).recommended).toMatchObject({ id: "business", high: 9999 });
  });

  it("rules out packages missing something that is not sold as an add-on", () => {
    const b = plan({ goal: "website", pages: 2, needs: ["analytics"] });
    expect(b.recommended?.id).toBe("business");
    expect(b.rejected).toEqual([{ id: "launch", name: "Launch Website", reason: "Does not include analytics" }]);
  });

  it("only offers Pro for advanced SEO or animations", () => {
    for (const need of ["seo", "animations"]) {
      const b = plan({ goal: "website", needs: [need] });
      expect(b.recommended?.id).toBe("pro");
      expect(b.alternatives).toEqual([]);
    }
  });

  it("never recommends something dearer than an alternative, for every website combination", () => {
    const needs = NEEDS_BY_GOAL.website;
    for (let mask = 0; mask < 1 << needs.length; mask++) {
      const picked: Need[] = needs.filter((_, i) => mask & (1 << i));
      for (let pages = 1; pages <= MAX_PAGES; pages++) {
        const b = plan({ goal: "website", pages, needs: picked });
        if (!b.recommended || b.alternatives.some((o) => o.high < b.recommended!.high)) {
          throw new Error(`Bad pick for ${pages} pages with ${picked.join(", ")}`);
        }
      }
    }
  });
});

describe("explanation", () => {
  it("does not claim the lowest total when another package might start lower", () => {
    const b = plan({ goal: "website", pages: 7 });
    expect(b.alternatives[0].low).toBeLessThan(b.recommended!.low);
    expect(b.why).toContain("Launch Website could start lower, but extra pages could take it to ₹10,999.");
  });

  it("claims the lowest total only when it is true", () => {
    expect(plan({ goal: "website", pages: 3 }).why).toContain("The lowest total");
  });
});

describe("estimate", () => {
  it("adds the extras that the live form leaves out of its total", () => {
    const b = plan({ goal: "website", pages: 7, needs: ["analytics", "cms", "payments"] });
    expect(b.recommended).toMatchObject({ id: "business", low: 9999 + 2999 + 2499, openEnded: true });
  });

  it("does not charge for a CMS that Pro already includes", () => {
    expect(plan({ goal: "website", needs: ["seo", "cms"] }).recommended?.low).toBe(19999);
  });

  it("lists unpriced work instead of hiding it in the total", () => {
    const b = plan({ goal: "store", products: "over25", needs: ["api"] });
    expect(b.recommended?.low).toBe(24999);
    expect(b.recommended?.customQuote).toHaveLength(2);
  });

  it("never invents a price for services without one", () => {
    for (const goal of ["ai", "growth", "cloud"]) {
      const b = plan({ goal, upkeep: "priority" });
      expect(b.recommended).toBeNull();
      expect(b.care).toBeNull();
      expect(b.milestones).toEqual([]);
    }
  });

  it("switches to regular prices when the launch offer ends, in India time", () => {
    const lastMoment = plan({ goal: "website" }, new Date("2027-01-31T18:29:59Z"));
    const after = plan({ goal: "website" }, new Date("2027-01-31T18:30:00Z"));
    expect(lastMoment).toMatchObject({ offerActive: true, recommended: { low: 4999 } });
    expect(after).toMatchObject({ offerActive: false, regularPrice: null, recommended: { low: 9999 } });
  });

  it("splits payments so they always add up to the total", () => {
    for (const total of [4999, 9999, 15497, 35001]) {
      expect(splitMilestones(total, total).reduce((s, m) => s + m.low, 0)).toBe(total);
    }
  });

  it("formats rupees the Indian way", () => {
    expect(formatRange({ low: 125000, high: 125000, openEnded: true })).toBe("₹1,25,000+");
  });
});

describe("answers and links", () => {
  it("drops answers that belong to another goal", () => {
    const a = answersSchema.parse({ goal: "store", needs: ["seo", "cms"], focus: ["voice"] });
    expect(a).toMatchObject({ needs: ["cms"], focus: [] });
  });

  it("round-trips through a shared link", () => {
    const a = answersSchema.parse({ goal: "website", pages: 9, needs: ["cms", "api"], starting: "migrate", upkeep: "growth" });
    expect(fromQuery(toQuery(a))).toEqual(a);
  });

  it("ignores broken links", () => {
    for (const q of ["", "goal=yacht", "goal=website&pages=9999", "goal=website&pages=abc", "goal=store&needs=free"]) {
      expect(fromQuery(q)).toBeNull();
    }
  });
});

describe("brief", () => {
  it("contains the scope, total and payment stages", () => {
    const a = answersSchema.parse({ goal: "website", pages: 5, needs: ["api"], upkeep: "basic" });
    const text = writeBrief(a, createBlueprint(a, DURING_OFFER));
    expect(text).toContain("Total: ₹6,499–₹7,999 plus custom quote");
    expect(text).toContain("Advanced API integration: custom quote");
    expect(text).toContain("Basic Care, ₹499 a month");
    expect(text).toContain("Project confirmation (50%)");
  });
});
