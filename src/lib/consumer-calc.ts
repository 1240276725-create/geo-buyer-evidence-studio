import type { ConsumerNeeds, ConsumerProduct, ReviewSummary } from "./consumer-data";
import type { BrandBrief } from "./dual-link";

export const PENDING = "待补充";

export type ProductScore = {
  product: ConsumerProduct;
  needMatch: number | null;
  priceScore: number | null;
  reviewScore: number | null;
  total: number | null;
  withinBudget: boolean | null;
  missing: string[];
  unknown: string[];
  pending: string[];
};

const WEIGHTS: Record<ConsumerNeeds["priority"], [number, number, number, number]> = {
  // need match, performance, price, reviews
  价格: [0.3, 0.2, 0.35, 0.15],
  性能: [0.3, 0.35, 0.15, 0.2],
  口碑: [0.3, 0.2, 0.15, 0.35],
};

export function featureState(p: ConsumerProduct, f: string): "yes" | "no" | "unknown" {
  if (p.featureStatus) return p.featureStatus[f] ?? "unknown";
  return p.features.includes(f) ? "yes" : "no";
}

/** Deterministic demo scoring weighted by priority; dimensions still 待补充 are excluded and weights renormalised. */
export function scoreProducts(needs: ConsumerNeeds, products: ConsumerProduct[], reviews: ReviewSummary[]): ProductScore[] {
  const [wNeed, wPerf, wPrice, wReview] = WEIGHTS[needs.priority];
  return products
    .map((product) => {
      const missing = needs.mustHave.filter((f) => featureState(product, f) === "no");
      const unknown = needs.mustHave.filter((f) => featureState(product, f) === "unknown");
      const known = needs.mustHave.length - unknown.length;
      const needMatch = !needs.mustHave.length ? 100 : known ? Math.round(((known - missing.length) / known) * 100) : null;
      const withinBudget = product.price === null ? null : product.price <= needs.budget;
      const priceScore = product.price === null ? null : withinBudget ? 100 : Math.max(0, Math.round(100 - ((product.price - needs.budget) / Math.max(needs.budget, 1)) * 200));
      const review = reviews.find((r) => r.productId === product.id);
      const reviewScore = review && review.rating !== null ? Math.round((review.rating / 5) * 100) : null;
      const parts: Array<[string, number | null, number]> = [["需求匹配", needMatch, wNeed], ["性能", product.performance, wPerf], ["价格", priceScore, wPrice], ["口碑", reviewScore, wReview]];
      const pending = parts.filter(([, v]) => v === null).map(([k]) => k);
      const usable = parts.filter(([, v]) => v !== null) as Array<[string, number, number]>;
      const wSum = usable.reduce((a, [, , w]) => a + w, 0);
      const total = usable.length >= 2 ? Math.round(usable.reduce((a, [, v, w]) => a + v * w, 0) / wSum) : null;
      return { product, needMatch, priceScore, reviewScore, total, withinBudget, missing, unknown, pending };
    })
    .sort((a, b) => (b.total ?? -1) - (a.total ?? -1));
}

export type ResearchMetric = { key: string; label: string; kind: "price" | "performance" | "requirement" | "reputation" | "market"; weight: number };

/** Research metrics come from the current requirements; priority decides order and weight. */
export function researchMetrics(needs: ConsumerNeeds): ResearchMetric[] {
  const [wNeed, wPerf, wPrice, wReview] = WEIGHTS[needs.priority];
  const per = needs.mustHave.length ? wNeed / needs.mustHave.length : 0;
  const list: ResearchMetric[] = [
    { key: "price", label: "价格与预算匹配度", kind: "price", weight: wPrice },
    { key: "performance", label: "核心性能（演示评分）", kind: "performance", weight: wPerf },
    ...needs.mustHave.map((f) => ({ key: `req:${f}`, label: f, kind: "requirement" as const, weight: per })),
    { key: "reputation", label: "口碑与可靠性", kind: "reputation", weight: wReview },
    { key: "market", label: "AI 搜索市场表现（来自 B 端诊断）", kind: "market", weight: 0 },
  ];
  const order = { 价格: ["price"], 性能: ["performance", "requirement"], 口碑: ["reputation"] }[needs.priority];
  return list
    .map((m, i) => ({ m, i, top: order.includes(m.kind) || order.includes(m.key) ? 0 : 1 }))
    .sort((a, b) => a.top - b.top || b.m.weight - a.m.weight || a.i - b.i)
    .map((x) => x.m);
}

export function reviewTopics(needs: ConsumerNeeds): string[] {
  const scene = needs.scenario.trim() || PENDING;
  const base = needs.mustHave.map((f) => `「${f}」在「${scene}」中的实际表现`);
  const extra = { 价格: "价格是否物有所值、隐性成本", 性能: "核心性能是否达到宣传水平", 口碑: "品牌可靠性、售后与长期使用问题" }[needs.priority];
  return [extra, ...base];
}

/** Candidates for a linked brief: the synced brand plus every B-side competitor, keeping data already entered for the same name. */
export function linkedCandidates(brief: BrandBrief, previous: ConsumerProduct[]): ConsumerProduct[] {
  const names: Array<[string, "brand" | "competitor"]> = [[brief.brand, "brand"], ...brief.competitors.map((c) => [c, "competitor"] as [string, "competitor"])];
  return names.map(([name, role], i) => {
    const old = previous.find((p) => p.featureStatus && p.brand === name);
    return old ?? { id: `link-${i}-${name}`, name: `${name} · ${brief.product}`, brand: name, role, price: null, performance: null, features: [], featureStatus: {}, pros: "", cons: "" };
  });
}

export function linkedReviews(products: ConsumerProduct[], previous: ReviewSummary[]): ReviewSummary[] {
  return products.map((p) => previous.find((r) => r.productId === p.id) ?? { productId: p.id, brandBackground: "", rating: null, positive: "", issues: "", focus: "", controversy: "", risk: "中" });
}

/** B-side diagnosis presence per candidate (demo samples): mentions and recommendations out of valid answers. */
export function marketPresence(brief: BrandBrief | null, product: ConsumerProduct): string {
  if (!brief || !product.featureStatus) return PENDING;
  const n = brief.samples.length;
  if (!n) return PENDING;
  if (product.role === "brand") {
    const m = brief.samples.filter((s) => s.brandMentioned).length;
    const r = brief.samples.filter((s) => s.brandRecommended).length;
    return `提及 ${m}/${n} · 推荐 ${r}/${n}`;
  }
  const hits = brief.samples.map((s) => s.competitorMatches?.find((c) => c.name === product.brand));
  if (hits.every((h) => !h)) {
    if (brief.competitors[0] !== product.brand) return PENDING;
    return `提及 ${brief.samples.filter((s) => s.competitorMentioned).length}/${n}`;
  }
  return `提及 ${hits.filter((h) => h?.mentioned).length}/${n} · 推荐 ${hits.filter((h) => h?.recommended).length}/${n}`;
}
