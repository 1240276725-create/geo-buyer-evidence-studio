import { describe, expect, it } from "vitest";
import { buildResearchContext, decisionStage, needsStage, productStage } from "@/lib/research-context";
import { CASES, simulateAnswer, type SearchResult } from "@/lib/search-research";

const runAll = (mode: "b2b" | "b2c") => CASES[mode].questions.map((q) => simulateAnswer(mode, q.id, "Google AI")!) as SearchResult[];
const state = (mode: "b2b" | "b2c", need = "") => ({ mode, platforms: ["Google AI" as const], need: { b2b: mode === "b2b" ? need : "", b2c: mode === "b2c" ? need : "" }, results: { b2b: runAll("b2b"), b2c: runAll("b2c") } });

describe("shared research context", () => {
  it("B2B stages only use Allshelter/ClearSpan", () => {
    const c = buildResearchContext(state("b2b", "寻找美国工业集装箱篷房供应商"));
    expect(productStage(c).map((p) => p.brand)).toEqual(["Allshelter", "ClearSpan"]);
    expect(c.target_market.zh).toBe("美国");
    expect(decisionStage(c).top?.brand).toBe("ClearSpan");
  });
  it("B2C stages only use consumer brands and parse the budget from the query", () => {
    const c = buildResearchContext(state("b2c", "寻找 300 美元以内适合 FPS 游戏的耳机"));
    expect(productStage(c).map((p) => p.brand)).toEqual(["SteelSeries", "HyperX", "Logitech"]);
    expect(c.budget.zh).toBe("300 美元以内");
    expect(JSON.stringify(needsStage(c))).not.toMatch(/供应商|资质|荷载/);
    expect(c.research_results.every((r) => r.id.startsWith("c"))).toBe(true);
  });
  it("changing the query changes downstream context", () => {
    expect(buildResearchContext(state("b2c", "200 美元 耳机")).budget.zh).toBe("200 美元以内");
  });
  it("no results means no recommendation", () => {
    const c = buildResearchContext({ ...state("b2c"), results: { b2b: [], b2c: [] } });
    expect(decisionStage(c).ready).toBe(false);
  });
});
