import { describe, expect, it } from "vitest";
import { seoTiers, seoComparisonGroups } from "./seoPricing";

describe("approved SEO package rules", () => {
  it("charges $450/$850/$1,350/$2,250 monthly", () => {
    expect(seoTiers.map(t => t.monthly)).toEqual([450, 850, 1350, 2250]);
  });
  it("charges a $500 build fee on all four packages", () => {
    expect(seoTiers.map(t => t.buildFee)).toEqual([500, 500, 500, 500]);
  });
  it("totals $950/$1,350/$1,850/$2,750 in the first month", () => {
    expect(seoTiers.map(t => t.firstMonth)).toEqual([950, 1350, 1850, 2750]);
    seoTiers.forEach(t => expect(t.firstMonth).toBe(t.monthly + t.buildFee));
  });
  it("includes 2/4/8 monthly blogs in Builder/Booster/Dominator", () => {
    expect(seoTiers.map(t => t.blogs)).toEqual([0, 2, 4, 8]);
  });
  it("includes 3+/6+/12+ monthly backlinks", () => {
    expect(seoTiers.map(t => t.backlinks)).toEqual([0, 3, 6, 12]);
  });
  it("includes as-needed/1/2 monthly service-area pages", () => {
    expect(seoTiers.map(t => t.servicePages)).toEqual([0, "As needed", 1, 2]);
  });
  it("includes monthly distribution from Builder onward", () => {
    const row = seoComparisonGroups.flatMap(g => g.rows).find(r => r.label === "Authority Signal Distribution");
    expect(row?.values).toEqual([false, "Monthly", "Monthly", "Monthly"]);
  });
  it("includes launch from Booster onward", () => {
    const row = seoComparisonGroups.flatMap(g => g.rows).find(r => r.label === "Authority Launch (onboarding)");
    expect(row?.values).toEqual([false, false, true, true]);
  });
  it("includes quarterly AI entity optimization only in Dominator", () => {
    const row = seoComparisonGroups.flatMap(g => g.rows).find(r => r.label === "AI Overview & entity optimization");
    expect(row?.values).toEqual([false, false, false, "Quarterly"]);
  });
});