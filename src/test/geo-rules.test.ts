import { describe, expect, it } from "vitest";

import { buildResearchClaims, calcQuote, claimVerification, diagnose } from "@/lib/geo-calc";
import { DEFAULT_EVIDENCE, DEFAULT_MONITORING, DEFAULT_PROFILE, DEFAULT_QUOTE, type Evidence } from "@/lib/geo-data";
import { buildProposal, evidenceRuleError, proposalToText } from "@/lib/proposal";

describe("pricing rules", () => {
  it("defaults: 60 scenes × 3 languages × 180 + 2 weeks × 12000 = 56,400, PR excluded", () => {
    const q = calcQuote(DEFAULT_QUOTE);
    expect(q.pages).toBe(180);
    expect(q.subtotal).toBe(56400);
  });
  it("adds selected catalogue services at fixed unit prices", () => {
    const q = calcQuote({ ...DEFAULT_QUOTE, selectedServices: [...DEFAULT_QUOTE.selectedServices, "diagnosis", "thirdParty"] });
    expect(q.subtotal).toBe(56400 + 8000 + 6 * 3000);
  });
});

describe("diagnosis", () => {
  it("overall rate = summed numerator / summed denominator", () => {
    expect(diagnose(DEFAULT_MONITORING).overall.brandRate).toBeCloseTo((90 / 600) * 100);
  });
});

describe("evidence rules", () => {
  const claims = buildResearchClaims(diagnose(DEFAULT_MONITORING));
  const report: Omit<Evidence, "id"> = { ...DEFAULT_EVIDENCE[0]!, type: "direct", status: "supported", claimId: "visibility-gap" };
  it("an industry report cannot be direct evidence for an AI metric claim", () => {
    expect(evidenceRuleError(report, claims)).not.toBeNull();
  });
  it("indirect evidence alone only partially supports the buyer claim", () => {
    expect(claimVerification("buyer-ai", DEFAULT_EVIDENCE)).toBe("partial");
  });
});

describe("proposal", () => {
  it("budget subtotal follows the quotation", () => {
    const config = { ...DEFAULT_QUOTE, scenes: 10 };
    const text = proposalToText(
      buildProposal({ project: "p", profile: DEFAULT_PROFILE, monitoring: DEFAULT_MONITORING, evidence: DEFAULT_EVIDENCE, config }),
    );
    expect(text).toContain(`已确认小计：${calcQuote(config).subtotal.toLocaleString("zh-CN")} 元`);
  });
});
