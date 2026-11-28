import { describe, expect, it } from "vitest";
import { scoreProducts } from "@/lib/consumer-calc";
import { DEFAULT_NEEDS, DEFAULT_PRODUCTS, DEFAULT_REVIEWS } from "@/lib/consumer-data";

describe("consumer purchase scoring", () => {
  it("flags missing must-have features and over-budget products", () => {
    const r = scoreProducts(DEFAULT_NEEDS, DEFAULT_PRODUCTS, DEFAULT_REVIEWS);
    const c = r.find((s) => s.product.id === "p3")!;
    expect(c.missing).toEqual(["通话降噪"]);
    expect(c.needMatch).toBe(50);
    expect(r.find((s) => s.product.id === "p1")!.withinBudget).toBe(false);
  });
  it("price priority ranks the cheaper in-budget product higher than the over-budget flagship", () => {
    const r = scoreProducts({ ...DEFAULT_NEEDS, priority: "价格" }, DEFAULT_PRODUCTS, DEFAULT_REVIEWS);
    const ids = r.map((s) => s.product.id);
    expect(ids.indexOf("p2")).toBeLessThan(ids.indexOf("p1"));
  });
});
