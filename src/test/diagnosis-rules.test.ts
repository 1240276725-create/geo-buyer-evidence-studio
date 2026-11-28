import { describe, expect, it } from "vitest";
import { AI_PLATFORMS, DEFAULT_DIAGNOSIS_SETUP } from "@/lib/diagnosis-platforms";
import { buildDemoDiagnosis, competitorRanking, diagnose, mentionRate } from "@/lib/geo-calc";

describe("platform diagnosis rules", () => {
  it("offers 6 international and 7 Chinese products with Gemini separate from Google Search AI", () => {
    expect(AI_PLATFORMS.filter((p) => p.group === "international")).toHaveLength(6);
    expect(AI_PLATFORMS.filter((p) => p.group === "domestic")).toHaveLength(7);
    expect(new Set(AI_PLATFORMS.map((p) => p.id)).size).toBe(13);
    const run = buildDemoDiagnosis(
      { ...DEFAULT_DIAGNOSIS_SETUP, platforms: ["gemini", "google-search"] },
      "Acme",
    );
    expect(run.rows.map((r) => r.platform)).toEqual(["Gemini", "Google AI Overviews / AI Mode"]);
  });
  it("executes only selected products, and a cleared selection creates no data", () => {
    expect(
      buildDemoDiagnosis({ ...DEFAULT_DIAGNOSIS_SETUP, platforms: ["deepseek"] }, "Acme").rows.map(
        (r) => r.platform,
      ),
    ).toEqual(["DeepSeek"]);
    expect(buildDemoDiagnosis({ ...DEFAULT_DIAGNOSIS_SETUP, platforms: [] }, "Acme")).toEqual({
      samples: [],
      rows: [],
    });
  });
  it("counts mentions and explicit recommendations separately from valid raw answers", () => {
    const run = buildDemoDiagnosis({ ...DEFAULT_DIAGNOSIS_SETUP, platforms: ["chatgpt"] }, "Acme");
    const row = run.rows[0];
    if (!row) throw new Error("Expected ChatGPT row");
    expect(row.queries).toBe(12);
    expect(row.answers).toBe(11);
    expect(row.brand).toBe(8);
    expect(row.brandRecommended).toBe(5);
    expect(row.brand).toBe(run.samples.filter((s) => s.valid && s.brandMentioned).length);
    expect(row.brandRecommended).toBe(
      run.samples.filter((s) => s.valid && s.brandRecommended).length,
    );
    expect(diagnose(run.rows).overall.brandRate).toBeCloseTo((8 / 11) * 100);
    expect(diagnose(run.rows).overall.brandRecommendRate).toBeCloseTo((5 / 11) * 100);
  });
  it("ranks multiple competitors using their own answer-level matches", () => {
    const competitors = [
      { id: "a", name: "Alpha" },
      { id: "b", name: "Beta" },
    ];
    const run = buildDemoDiagnosis({ ...DEFAULT_DIAGNOSIS_SETUP, competitors }, "Acme");
    const ranked = competitorRanking(run.rows, run.samples, competitors);
    expect(ranked).toHaveLength(2);
    for (const c of ranked) {
      const mentions = run.samples.filter(
        (s) => s.valid && s.competitorMatches?.some((m) => m.id === c.id && m.mentioned),
      ).length;
      const recommended = run.samples.filter(
        (s) => s.valid && s.competitorMatches?.some((m) => m.id === c.id && m.recommended),
      ).length;
      expect(c.mentions).toBe(mentions);
      expect(c.recommendations).toBe(recommended);
      expect(c.mentionRate).toBe(mentionRate(mentions, 22));
    }
    const [first, second] = ranked;
    if (!first || !second) throw new Error("Missing competitors");
    expect(first.mentionRate ?? 0).toBeGreaterThanOrEqual(second.mentionRate ?? 0);
  });
  it("reports no valid rate when every question is empty", () => {
    const run = buildDemoDiagnosis(
      { ...DEFAULT_DIAGNOSIS_SETUP, questions: [{ id: "empty", zh: "", en: "" }] },
      "Acme",
    );
    expect(diagnose(run.rows).overall.brandRate).toBeNull();
  });
  it("platform filtering recomputes the denominator from the filtered data", () => {
    const run = buildDemoDiagnosis(DEFAULT_DIAGNOSIS_SETUP, "Acme");
    const selected = run.rows.filter((r) => r.platform === "ChatGPT");
    const result = diagnose(selected);
    expect(result.overall.answers).toBe(11);
    expect(result.overall.brandRate).toBeCloseTo((8 / 11) * 100);
    expect(diagnose(run.rows).overall.answers).toBe(22);
  });
});
