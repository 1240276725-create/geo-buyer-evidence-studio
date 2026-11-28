import type { EvidenceType, VerificationStatus } from "./geo-data";
export const RESEARCH_SOURCE_EN: Record<string, string> = {
  行业报告: "Industry report",
  行业白皮书: "Industry white paper",
  采购平台: "Procurement platform",
  企业官网: "Company website",
  产品资料: "Product documentation",
  行业媒体: "Trade media",
  公开买家讨论: "Public buyer discussion",
  访谈资料: "Interview material",
  "AI 搜索原始回答": "Original AI search answer",
  其他: "Other",
};
export const RESEARCH_TYPE_EN: Record<EvidenceType, { label: string; rule: string }> = {
  direct: {
    label: "Direct evidence",
    rule: "Original material supporting a specific judgment. AI metric verification also requires original questions, answers and sampling records.",
  },
  indirect: {
    label: "Indirect evidence",
    rule: "Auxiliary industry or buyer context; it cannot directly prove brand AI metrics or actual target buyer behavior.",
  },
  gap: {
    label: "Evidence gap",
    rule: "Insufficient reliable material to support or contradict the research question.",
  },
};
export const RESEARCH_STATUS_EN: Record<VerificationStatus, string> = {
  supported: "Supported",
  partial: "Partially supported",
  unverified: "Unverified",
  contradicted: "Conflicting evidence",
};
