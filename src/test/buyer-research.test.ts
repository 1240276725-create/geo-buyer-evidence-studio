import { describe, expect, it } from "vitest";
import {
  defaultResearchQuestions,
  diagnosisSignature,
  questionSynthesis,
  researchReportText,
  safeSourceUrl,
  syncResearchQuestions,
} from "@/lib/buyer-research";
import {
  DEFAULT_ANSWER_SAMPLES,
  DEFAULT_EVIDENCE,
  DEFAULT_MONITORING,
  type Evidence,
} from "@/lib/geo-data";

describe("diagnosis to buyer research", () => {
  it("syncs original question, platform, answer, detection flags and objective", () => {
    const synced = syncResearchQuestions(
      [],
      DEFAULT_MONITORING,
      DEFAULT_ANSWER_SAMPLES,
      "2026-11-28T08:59:00Z",
    );
    const q = synced.find((item) => item.id === "visibility-gap");
    expect(q?.origin).toBe("diagnosis");
    expect(q?.diagnosis?.samples[0]?.question).toBe(DEFAULT_ANSWER_SAMPLES[0]?.question);
    expect(q?.diagnosis?.samples[0]?.platform).toBe("ChatGPT");
    expect(q?.diagnosis?.samples[0]?.answer).toBe(DEFAULT_ANSWER_SAMPLES[0]?.answer);
    expect(q?.diagnosis?.samples[0]?.brandMentioned).toBe(true);
    expect(q?.diagnosis?.samples[0]?.brandRecommended).toBe(true);
    expect(q?.diagnosis?.samples[0]?.brandCited).toBe(false);
    expect(q?.diagnosis?.metrics[0]?.brand).toBe(36);
    expect(q?.objective).toContain("原始测试问题");
  });
  it("does not duplicate the same diagnosis sync", () => {
    const first = syncResearchQuestions(
      defaultResearchQuestions(DEFAULT_MONITORING),
      DEFAULT_MONITORING,
      DEFAULT_ANSWER_SAMPLES,
      "first",
    );
    expect(
      syncResearchQuestions(first, DEFAULT_MONITORING, DEFAULT_ANSWER_SAMPLES, "second"),
    ).toEqual(first);
    expect(first).toHaveLength(4);
  });
  it("keeps edited questions and independent snapshots when diagnosis changes", () => {
    const first = syncResearchQuestions([], DEFAULT_MONITORING, DEFAULT_ANSWER_SAMPLES, "first");
    const edited = first.map((q) =>
      q.id === "visibility-gap" ? { ...q, title: "Edited", objective: "User objective" } : q,
    );
    const changed = DEFAULT_MONITORING.map((m) => ({ ...m, brand: 20 }));
    const next = syncResearchQuestions(edited, changed, DEFAULT_ANSWER_SAMPLES, "second");
    expect(next).toHaveLength(4);
    expect(next[0]?.title).toBe("Edited");
    expect(next[0]?.objective).toBe("User objective");
    expect(next[0]?.diagnosis?.metrics[0]?.brand).toBe(20);
    expect(first[0]?.diagnosis?.metrics[0]?.brand).toBe(36);
    expect(diagnosisSignature(changed, DEFAULT_ANSWER_SAMPLES)).not.toBe(
      diagnosisSignature(DEFAULT_MONITORING, DEFAULT_ANSWER_SAMPLES),
    );
  });
});
describe("evidence scoped synthesis", () => {
  const buyer = defaultResearchQuestions(DEFAULT_MONITORING).find((q) => q.id === "buyer-ai");
  const report = DEFAULT_EVIDENCE.find((e) => e.id === "nrg-2025");
  it("indirect B2B evidence never proves actual target buyer behavior", () => {
    if (!buyer) throw new Error("Missing buyer question");
    const s = questionSynthesis(buyer, DEFAULT_EVIDENCE);
    expect(s.status).toBe("partial");
    expect(s.direct).toHaveLength(0);
    expect(s.gaps).toHaveLength(3);
    expect(s.findings[0]?.url).toBe(
      "https://www.nrgmr.com/resources/Google%20B2B%20Buyer%20Journey_October_2025.pdf",
    );
  });
  it("empty evidence remains unverified", () => {
    if (!buyer) throw new Error("Missing buyer question");
    expect(questionSynthesis(buyer, []).status).toBe("unverified");
    expect(questionSynthesis(buyer, []).findings).toHaveLength(0);
  });
  it("unverified and conflicting records do not become supported findings", () => {
    if (!buyer || !report) throw new Error("Missing defaults");
    const entries: Evidence[] = [{ ...report, status: "unverified" }];
    expect(questionSynthesis(buyer, entries).findings).toHaveLength(0);
    expect(questionSynthesis(buyer, [{ ...report, status: "contradicted" }]).status).toBe(
      "contradicted",
    );
  });
  it("industry sources cannot directly support AI metric conclusions", () => {
    const metric = defaultResearchQuestions(DEFAULT_MONITORING)[0];
    if (!metric || !report) throw new Error("Missing defaults");
    expect(
      questionSynthesis(metric, [
        { ...report, type: "direct", status: "supported", claimId: metric.id },
      ]).findings,
    ).toHaveLength(0);
  });
  it("report only includes evidence linked to its question", () => {
    if (!buyer || !report) throw new Error("Missing defaults");
    const text = researchReportText(
      [buyer],
      [
        ...DEFAULT_EVIDENCE,
        { ...report, id: "other", title: "Other unrelated record", claimId: "other" },
      ],
      "zh",
    );
    expect(text).toContain(report.url);
    expect(text).not.toContain("Other unrelated record");
  });
  it("rejects executable or malformed source URLs", () => {
    expect(safeSourceUrl("javascript:alert(1)")).toBe(false);
    expect(safeSourceUrl("not-a-url")).toBe(false);
    expect(safeSourceUrl("https://www.nrgmr.com/")).toBe(true);
  });
});
