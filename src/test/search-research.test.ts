import { describe, expect, it } from "vitest";
import { CASES, DIMENSIONS, SEARCH_EVIDENCE_PREFIX, mergeSearchEvidence, searchToEvidence, simulateAnswer } from "@/lib/search-research";

const run = (mode: "b2b" | "b2c") => CASES[mode].questions.flatMap((q) => [simulateAnswer(mode, q.id, "ChatGPT")!, simulateAnswer(mode, q.id, "Google AI")!]);

describe("AI search research modes", () => {
  it("switching mode switches questions and dimensions", () => {
    expect(CASES.b2b.questions[0]!.q.en).not.toBe(CASES.b2c.questions[0]!.q.en);
    expect(DIMENSIONS.b2b.map((d) => d.zh)).toContain("供应商推荐");
    expect(DIMENSIONS.b2c.map((d) => d.zh)).toContain("商品及品牌推荐");
  });
  it("B2C content never includes B2B-only analysis", () => {
    const text = JSON.stringify([CASES.b2c, DIMENSIONS.b2c]);
    for (const w of ["供应商", "资质", "荷载", "采购"]) expect(text).not.toContain(w);
  });
  it("every answer is simulated", () => {
    for (const r of [...run("b2b"), ...run("b2c")]) { expect(r.simulated).toBe(true); expect(r.answer.zh.startsWith("模拟回答")).toBe(true); }
  });
  it("returned evidence uses three types, is never supported and does not duplicate", () => {
    const ev = searchToEvidence(run("b2b"), { metric: "m", buyer: "b" }, "2026-11-28T00:00:00Z");
    expect(new Set(ev.map((e) => e.type))).toEqual(new Set(["direct", "indirect", "gap"]));
    expect(ev.every((e) => e.status !== "supported" && e.id.startsWith(SEARCH_EVIDENCE_PREFIX))).toBe(true);
    expect(mergeSearchEvidence(mergeSearchEvidence([], ev), ev)).toHaveLength(ev.length);
  });
});
