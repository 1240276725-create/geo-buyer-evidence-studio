import type { AiAnswerSample, Evidence } from "./geo-data";
import type { ResearchQuestion } from "./buyer-research";

export type LinkStatus = "pending" | "synced" | "verifying" | "returned";

/** Research object handed from the brand (B) side to the buyer (C) side. */
export type BrandBrief = {
  projectId: string;
  syncedAt: string;
  signature: string;
  brand: string;
  product: string;
  industry: string;
  market: string;
  competitors: string[];
  issues: string[];
  questions: Array<{ id: string; title: string; kind: string }>;
  samples: AiAnswerSample[];
};

export type BuyerSearchResult = {
  id: string;
  platform: string;
  question: string;
  answer: string;
  brandMentioned: boolean;
  brandRecommended: boolean;
  brandCited: boolean;
  competitorMentioned: boolean;
  citedSource: string;
};

export function linkProjectId(project: string, brand: string) {
  return `${project.trim()}::${brand.trim()}`;
}

export function briefSignature(input: Omit<BrandBrief, "syncedAt" | "signature">) {
  return JSON.stringify([input.projectId, input.brand, input.product, input.market, input.competitors, input.questions.map((q) => q.id + q.title), input.samples.map((s) => s.id + s.brandMentioned + s.brandRecommended + s.brandCited)]);
}

export function buildBrief(args: {
  project: string;
  brand: string;
  product: string;
  industry: string;
  market: string;
  competitors: string[];
  questions: ResearchQuestion[];
  samples: AiAnswerSample[];
  issues: string[];
  now: string;
}): BrandBrief {
  const base = {
    projectId: linkProjectId(args.project, args.brand),
    brand: args.brand,
    product: args.product,
    industry: args.industry,
    market: args.market,
    competitors: args.competitors.filter((c) => c.trim()),
    issues: args.issues,
    questions: args.questions.map((q) => ({ id: q.id, title: q.title, kind: q.kind })),
    samples: args.samples.filter((s) => s.valid !== false).map((s) => ({ ...s })),
  };
  return { ...base, syncedAt: args.now, signature: briefSignature(base) };
}

/** Deterministic demo observation of buyer-side AI search, built from the brief's own sampled answers. */
export function simulateBuyerSearch(brief: BrandBrief): BuyerSearchResult[] {
  return brief.samples.map((s) => ({
    id: `bs-${s.id}`,
    platform: s.platform,
    question: s.question,
    answer: s.answer,
    brandMentioned: s.brandMentioned,
    brandRecommended: s.brandRecommended,
    brandCited: s.brandCited,
    competitorMentioned: s.competitorMentioned,
    citedSource: s.brandCited ? `${brief.brand} 官网/资料（演示）` : "未引用品牌信息来源",
  }));
}

export const LINK_EVIDENCE_PREFIX = "c-link-";

/** Converts returned buyer-side results into B-side evidence: direct, indirect and gap. Never "supported": demo data still needs verification. */
export function feedbackToEvidence(brief: BrandBrief, results: BuyerSearchResult[], now: string): Evidence[] {
  const metricQ = brief.questions.find((q) => q.kind === "ai-metric");
  const buyerQ = brief.questions.find((q) => q.kind === "buyer-behavior") ?? metricQ;
  const date = now.slice(0, 10);
  const base = { source: "C 端买家搜索研究（演示）", collectedAt: date, date, audience: `${brief.market} ${brief.product} 买家（模拟场景）`, reliability: "演示", relevance: "高", recency: "当前" };
  const out: Evidence[] = [];
  const platforms = [...new Set(results.map((r) => r.platform))];
  for (const p of platforms) {
    const rs = results.filter((r) => r.platform === p);
    const m = rs.filter((r) => r.brandMentioned).length;
    const rec = rs.filter((r) => r.brandRecommended).length;
    const cit = rs.filter((r) => r.brandCited).length;
    const comp = rs.filter((r) => r.competitorMentioned).length;
    out.push({
      ...base,
      id: `${LINK_EVIDENCE_PREFIX}direct-${p}`,
      title: `${p} 买家搜索场景：${brief.brand} 呈现情况`,
      sourceType: "AI 搜索原始回答",
      url: `demo://consumer-search/${encodeURIComponent(p)}`,
      excerpt: rs.map((r) => `问：${r.question} 答：${r.answer}`).join(" / ").slice(0, 600),
      conclusion: `${rs.length} 条模拟回答中，品牌提及 ${m}、推荐 ${rec}、引用 ${cit}；竞品出现 ${comp}。`,
      type: "direct",
      status: "unverified",
      claimId: metricQ?.id ?? "",
      matchReason: "C 端回传的 AI 平台原始回答（模拟），对应 AI 指标问题",
      supports: `${p} 上 ${brief.brand} 的提及/推荐/引用表现`,
      limitation: "演示回答，需真实采样后才能标记为已支持",
    });
  }
  const compTotal = results.filter((r) => r.competitorMentioned).length;
  out.push({
    ...base,
    id: `${LINK_EVIDENCE_PREFIX}indirect-competitors`,
    title: `买家搜索中的竞品出现情况（${brief.competitors.join("、") || "竞品"}）`,
    sourceType: "C 端研究汇总",
    url: "demo://consumer-search/competitors",
    excerpt: `竞品在 ${compTotal}/${results.length} 条回答中出现。`,
    conclusion: `竞品在 ${compTotal}/${results.length} 条模拟买家搜索回答中出现，提示品牌呈现差异。`,
    type: "indirect",
    status: "partial",
    claimId: buyerQ?.id ?? "",
    matchReason: "反映买家比较场景中的品牌竞争格局，但不直接证明买家行为",
    supports: "AI 搜索比较场景中存在竞品分流",
    limitation: "仅为模拟回答汇总",
  });
  out.push({
    ...base,
    id: `${LINK_EVIDENCE_PREFIX}gap-real-buyers`,
    title: "目标买家是否真实使用这些 AI 搜索问题",
    sourceType: "证据缺口",
    url: "",
    excerpt: "",
    conclusion: "待补充证据",
    type: "gap",
    status: "unverified",
    claimId: buyerQ?.id ?? "",
    matchReason: "",
    supports: "",
    limitation: "需买家访谈或真实搜索日志验证",
  });
  return out;
}

export function mergeReturnedEvidence(current: Evidence[], returned: Evidence[]) {
  return [...current.filter((e) => !e.id.startsWith(LINK_EVIDENCE_PREFIX)), ...returned];
}
