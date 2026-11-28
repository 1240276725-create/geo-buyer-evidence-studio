import { describe, expect, it } from "vitest";
import { calcQuote, scopeQuoteConfig } from "@/lib/geo-calc";
import { DEFAULT_QUOTE, DEFAULT_PROFILE, DEFAULT_MONITORING, DEFAULT_EVIDENCE } from "@/lib/geo-data";
import { buildProposal, proposalToHtml, proposalToText } from "@/lib/proposal";
import { cloneDefaultQuote } from "@/lib/workspace-store";

describe("model-based demo monitoring fees", () => {
  it("different AI models cost different amounts over the same two-week period", () => {
    const chatgpt = calcQuote({ ...DEFAULT_QUOTE, monitoringPlatforms: ["chatgpt"], weeks: 2 });
    const google = calcQuote({ ...DEFAULT_QUOTE, monitoringPlatforms: ["google-search"], weeks: 2 });
    expect(chatgpt.monitoringFee).toBe(10000);
    expect(google.monitoringFee).toBe(14000);
    expect(chatgpt.contentFee).toBe(google.contentFee);
  });
  it("adds selected models' weekly rates and multiplies only by monitoring weeks", () => {
    const q = calcQuote({ ...DEFAULT_QUOTE, monitoringPlatforms: ["chatgpt", "deepseek"], weeks: 3 });
    expect(q.monitoringWeeklyPrice).toBe(7500);
    expect(q.monitoringFee).toBe(22500);
    expect(q.subtotal).toBe(54900);
    expect(q.lines.find((line) => line.key === "monitoring")?.amount).toBe(22500);
  });
  it("does not charge monitoring when no model is selected", () => {
    const q = calcQuote(scopeQuoteConfig({ ...DEFAULT_QUOTE, monitoringPlatforms: [] }));
    expect(q.monitoringFee).toBe(0);
    expect(q.monitoringModels).toEqual([]);
    expect(q.subtotal).toBe(32400);
  });
  it("does not charge twice for repeated model selections", () => {
    expect(calcQuote({ ...DEFAULT_QUOTE, monitoringPlatforms: ["chatgpt", "chatgpt"] }).monitoringFee).toBe(10000);
  });
  it("zero monitoring weeks do not incur a monitoring fee", () => {
    expect(calcQuote({ ...DEFAULT_QUOTE, monitoringPlatforms: ["claude"], weeks: 0 }).monitoringFee).toBe(0);
  });
  it("preserves default monitoring fees for legacy snapshots without model selections", () => {
    const { monitoringPlatforms: omitted, ...legacy } = DEFAULT_QUOTE;
    expect(omitted).toEqual(["chatgpt", "google-search"]);
    expect(calcQuote(legacy).monitoringFee).toBe(24000);
    expect(calcQuote(legacy).subtotal).toBe(56400);
  });
  it("clones model selections without sharing the default array", () => {
    const clone = cloneDefaultQuote();
    clone.monitoringPlatforms?.push("claude");
    expect(DEFAULT_QUOTE.monitoringPlatforms).toEqual(["chatgpt", "google-search"]);
  });
  it("passes selected models and prices into both languages and exports", () => {
    const input = { project: "Test", profile: DEFAULT_PROFILE, monitoring: DEFAULT_MONITORING, evidence: DEFAULT_EVIDENCE, config: { ...DEFAULT_QUOTE, monitoringPlatforms: ["deepseek" as const], weeks: 3 } };
    const zh = buildProposal(input, "zh");
    const en = buildProposal(input, "en");
    expect(zh.quote.monitoringFee).toBe(7500);
    expect(zh.quote.subtotal).toBe(39900);
    expect(en.quote).toEqual(zh.quote);
    expect(proposalToText(zh)).toContain("DeepSeek：2,500 元 / 周 × 3 周 = 7,500 元");
    expect(proposalToHtml(en)).toContain("DeepSeek：CNY 2,500 / week × 3 weeks = CNY 7,500");
    expect(proposalToHtml(en)).toContain("CNY 39,900");
  });
});