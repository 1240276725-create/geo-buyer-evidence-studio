import { describe, expect, it } from "vitest";
import { buildBrief, feedbackToEvidence, linkProjectId, mergeReturnedEvidence, simulateBuyerSearch } from "@/lib/dual-link";
import { DEFAULT_ANSWER_SAMPLES, DEFAULT_EVIDENCE, DEFAULT_MONITORING } from "@/lib/geo-data";
import { defaultResearchQuestions } from "@/lib/buyer-research";
import { evidenceRuleError } from "@/lib/proposal";

const brief = buildBrief({ project: "P", brand: "B", product: "篷房", industry: "工业", market: "美国", competitors: ["竞品 A"], questions: defaultResearchQuestions(DEFAULT_MONITORING), samples: DEFAULT_ANSWER_SAMPLES, issues: [], now: "2026-11-28T00:00:00Z" });

describe("B/C dual link", () => {
  it("keys the brief to the same project and brand", () => {
    expect(brief.projectId).toBe(linkProjectId("P", "B"));
  });
  it("returns direct, indirect and gap evidence, never supported, passing evidence rules", () => {
    const ev = feedbackToEvidence(brief, simulateBuyerSearch(brief), "2026-11-28T00:00:00Z");
    expect(new Set(ev.map((e) => e.type))).toEqual(new Set(["direct", "indirect", "gap"]));
    expect(ev.some((e) => e.status === "supported")).toBe(false);
    for (const e of ev) expect(evidenceRuleError(e, defaultResearchQuestions(DEFAULT_MONITORING))).toBeNull();
  });
  it("repeat return replaces earlier returned evidence instead of duplicating", () => {
    const ev = feedbackToEvidence(brief, simulateBuyerSearch(brief), "x");
    const once = mergeReturnedEvidence(DEFAULT_EVIDENCE, ev);
    expect(mergeReturnedEvidence(once, ev)).toHaveLength(once.length);
  });
});

import { linkedCandidates, researchMetrics, scoreProducts as score } from "@/lib/consumer-calc";
import { DEFAULT_NEEDS } from "@/lib/consumer-data";

describe("C-side research derived from B sync", () => {
  it("candidates are the synced brand plus B competitors, with data pending", () => {
    const c = linkedCandidates({ ...brief, competitors: ["X", "Y"] }, []);
    expect(c.map((p) => p.brand)).toEqual(["B", "X", "Y"]);
    expect(c.every((p) => p.price === null)).toBe(true);
    expect(score(DEFAULT_NEEDS, c, []).every((s) => s.total === null)).toBe(true);
  });
  it("metrics follow requirements and priority order", () => {
    const m = researchMetrics({ ...DEFAULT_NEEDS, mustHave: ["抗风"], priority: "价格" });
    expect(m[0]!.key).toBe("price");
    expect(m.some((x) => x.label === "抗风")).toBe(true);
    expect(researchMetrics({ ...DEFAULT_NEEDS, priority: "口碑" })[0]!.key).toBe("reputation");
  });
});
