import { describe, expect, it } from "vitest";
import { DEFAULT_EVIDENCE, DEFAULT_MONITORING, DEFAULT_PROFILE, DEFAULT_QUOTE } from "@/lib/geo-data";
import { defaultResearchQuestions } from "@/lib/buyer-research";
import { buildProposal, proposalToHtml, proposalToText } from "@/lib/proposal";
import { calcQuote, scopeQuoteConfig } from "@/lib/geo-calc";

const input = {
  project: "Client project", profile: DEFAULT_PROFILE,
  monitoring: DEFAULT_MONITORING, evidence: DEFAULT_EVIDENCE,
  config: DEFAULT_QUOTE, researchQuestions: defaultResearchQuestions(DEFAULT_MONITORING),
};

describe("shared client proposal data", () => {
  it("has exactly diagnosis, buyer research and pricing in the shared output model", () => {
    const p = buildProposal(input);
    expect(p.sections.map((s) => s.id)).toEqual(["background", "research", "budget"]);
    expect(proposalToText(p)).toContain(p.research.items[0]?.url ?? "Missing evidence");
    expect((proposalToHtml(p).match(/<section>/g) ?? []).length).toBe(3);
  });
  it("ignores legacy catalogue selections so no hidden fees appear", () => {
    const config = { ...DEFAULT_QUOTE, selectedServices: ["diagnosis" as const] };
    const q = calcQuote(scopeQuoteConfig(config));
    expect(q.lines.map((l) => l.key)).toEqual(["content", "monitoring"]);
    expect(q.subtotal).toBe(56400);
    expect(buildProposal({ ...input, config }).quote).toEqual(q);
  });
  it("reads changed diagnosis numerators, not fixed rates", () => {
    const proposal = buildProposal({ ...input, monitoring: DEFAULT_MONITORING.map((m) => ({ ...m, brand: 30 })) });
    expect(proposal.diag.overall.brandRate).toBe(10);
    expect(proposal.diag.platforms.map((p) => p.brandRate)).toEqual([10, 10]);
  });
  it("only includes evidence attached to current research questions", () => {
    const proposal = buildProposal({ ...input, researchQuestions: [] });
    expect(proposal.research.items).toHaveLength(0);
    expect(proposal.research.gaps).toHaveLength(0);
  });
  it("unverified direct material is not promoted to a supported finding", () => {
    const report = DEFAULT_EVIDENCE.find((e) => e.id === "nrg-2025");
    if (!report) throw new Error("Missing report");
    const p = buildProposal({ ...input, evidence: [{ ...report, type: "direct", status: "unverified" }] });
    expect(p.research.supports).toEqual([]);
  });
  it("conflicting material is not promoted to a supported finding", () => {
    const report = DEFAULT_EVIDENCE.find((e) => e.id === "nrg-2025");
    if (!report) throw new Error("Missing report");
    expect(buildProposal({ ...input, evidence: [{ ...report, status: "contradicted" }] }).research.supports).toEqual([]);
  });
  it("scenario quantity updates content pages and the budget", () => {
    const p = buildProposal({ ...input, config: { ...DEFAULT_QUOTE, scenes: 10 } });
    expect(p.quote.pages).toBe(30);
    expect(p.quote.subtotal).toBe(29400);
  });
  it("languages update content quantity and the budget", () => {
    const p = buildProposal({ ...input, config: { ...DEFAULT_QUOTE, languages: ["英语"] } });
    expect(p.quote.pages).toBe(60);
    expect(p.quote.subtotal).toBe(34800);
  });
  it("content period does not multiply the budget", () => {
    expect(buildProposal({ ...input, config: { ...DEFAULT_QUOTE, contentMonths: 6 } }).quote.subtotal).toBe(56400);
  });
  it("monitoring period updates the budget", () => {
    expect(buildProposal({ ...input, config: { ...DEFAULT_QUOTE, weeks: 3 } }).quote.subtotal).toBe(68400);
  });
  it("locale changes preserve business data and computed prices", () => {
    const zh = buildProposal(input, "zh");
    const en = buildProposal(input, "en");
    expect(en.quote).toEqual(zh.quote);
    expect(en.diag).toEqual(zh.diag);
    expect(input.profile.market).toBe("美国");
  });
  it("edited client notes survive regenerated prices without replacing computed fees", () => {
    const p = buildProposal({ ...input, proposalNotes: { zh: { budget: "客户要求分阶段交付" } }, config: { ...DEFAULT_QUOTE, scenes: 10 } });
    const block = p.sections.find((s) => s.id === "budget")?.blocks.at(-1);
    expect(block).toEqual({ kind: "p", text: "客户补充说明: 客户要求分阶段交付" });
    expect(p.quote.subtotal).toBe(29400);
  });
});