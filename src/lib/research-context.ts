// Shared research context for the four C-side stages. Everything derives from the current
// mode, raw query, platforms and simulated results, so pages can never show stale or cross-mode data.
import { CASES, summarize, type Bi, type ResearchMode, type SearchPlatform, type SearchResult } from "./search-research";

export type ResearchContext = {
  research_mode: ResearchMode;
  user_type: Bi;
  research_query: string;
  product_category: Bi;
  target_market: Bi;
  budget: Bi;
  selected_ai_platforms: SearchPlatform[];
  identified_products: Array<{ brand: string; product: Bi; source: string }>;
  identified_brands: Array<{ brand: string; mentioned: number; recommended: number; cited: number; role: Bi }>;
  research_results: SearchResult[];
};

const PENDING: Bi = { zh: "待补充", en: "To be added" };
const b = (zh: string, en: string): Bi => ({ zh, en });

const PRODUCTS: Record<ResearchMode, Array<{ brand: string; product: Bi; source: string }>> = {
  b2b: [
    { brand: "Allshelter", product: b("集装箱篷房（Container Shelters）", "Container Shelters"), source: "https://www.allshelterusa.com/" },
    { brand: "ClearSpan", product: b("工业织物建筑（Fabric Buildings）", "Industrial Fabric Buildings"), source: "https://www.clearspan.com/" },
  ],
  b2c: [
    { brand: "SteelSeries", product: b("Arctis Nova 系列", "Arctis Nova series"), source: "https://steelseries.com/" },
    { brand: "HyperX", product: b("Cloud 系列", "Cloud series"), source: "https://hyperx.com/" },
    { brand: "Logitech", product: b("G Pro X 系列", "G Pro X series"), source: "https://www.logitechg.com/" },
  ],
};

/** Reads a budget such as "300 美元", "$300" or "300 USD" from the raw query; otherwise pending. */
export function parseBudget(q: string): Bi {
  const m = q.match(/\$\s?(\d[\d,]*)/) ?? q.match(/(\d[\d,]*)\s?(美元|USD|dollars?)/i);
  if (m?.[1]) return b(`${m[1]} 美元以内`, `Up to $${m[1]}`);
  const y = q.match(/(\d[\d,]*)\s?(元|人民币|RMB|CNY)/i);
  if (y?.[1]) return b(`${y[1]} 元以内`, `Up to CNY ${y[1]}`);
  return PENDING;
}

export function parseMarket(q: string, mode: ResearchMode): Bi {
  if (/美国|\bUS\b|USA|United States/i.test(q)) return b("美国", "United States");
  if (/中国|China/i.test(q)) return b("中国", "China");
  return mode === "b2b" ? b("美国（案例默认）", "United States (case default)") : PENDING;
}

export function buildResearchContext(s: { mode: ResearchMode; need: Record<ResearchMode, string>; platforms: SearchPlatform[]; results: Record<ResearchMode, SearchResult[]> }): ResearchContext {
  const mode = s.mode;
  const kase = CASES[mode];
  const query = s.need[mode].trim() || kase.need.zh;
  const results = s.results[mode];
  const sum = summarize(mode, results);
  const category = mode === "b2b"
    ? b("工业集装箱篷房 / 工业织物建筑", "Container shelters / industrial fabric buildings")
    : /耳机|headset/i.test(query) ? b("游戏耳机", "Gaming headsets") : PENDING;
  return {
    research_mode: mode,
    user_type: mode === "b2b" ? b("企业采购商", "Business buyer") : b("普通消费者", "Consumer"),
    research_query: query,
    product_category: category,
    target_market: parseMarket(query, mode),
    budget: parseBudget(query),
    selected_ai_platforms: [...s.platforms],
    identified_products: PRODUCTS[mode],
    identified_brands: sum.brands.map((x, i) => ({ ...x, role: mode === "b2b" ? (i === 0 ? b("目标品牌", "Target brand") : b("竞品", "Competitor")) : b("候选品牌", "Candidate brand") })),
    research_results: results,
  };
}

export type StageRow = { label: Bi; value: Bi };

export function needsStage(c: ResearchContext): StageRow[] {
  const factors = [...new Map(c.research_results.flatMap((r) => r.factors).map((f) => [f.zh, f])).values()];
  const fz = factors.map((f) => f.zh).join("、"), fe = factors.map((f) => f.en).join(", ");
  const fromAnswers = (zh: string, en: string) => (factors.length ? b(fz, fe) : b(zh, en));
  const scenario = /FPS/i.test(c.research_query) ? b("FPS 游戏", "FPS gaming") : /游戏|gam/i.test(c.research_query) ? b("游戏", "Gaming") : PENDING;
  return c.research_mode === "b2b"
    ? [
        { label: b("采购需求", "Procurement need"), value: b(c.research_query, c.research_query) },
        { label: b("产品类别", "Category"), value: c.product_category },
        { label: b("目标市场", "Target market"), value: c.target_market },
        { label: b("技术要求", "Technical requirements"), value: fromAnswers("风/雪荷载、跨度、篷布材料（待模拟回答确认）", "Wind/snow loads, span, fabric (pending answers)") },
        { label: b("供应商筛选标准", "Supplier criteria"), value: b("产品线覆盖、技术文件完整度、公开案例", "Product coverage, technical documentation, public cases") },
        { label: b("资质", "Credentials"), value: b("工程计算 / 认证文件（待核验）", "Engineering calcs / certifications (to verify)") },
        { label: b("预算", "Budget"), value: c.budget },
        { label: b("交付要求", "Delivery"), value: b("交付周期与安装方式（待补充）", "Lead time and installation (to be added)") },
      ]
    : [
        { label: b("消费需求", "Consumer need"), value: b(c.research_query, c.research_query) },
        { label: b("使用场景", "Use case"), value: scenario },
        { label: b("产品类别", "Category"), value: c.product_category },
        { label: b("预算", "Budget"), value: c.budget },
        { label: b("功能偏好", "Feature preferences"), value: fromAnswers("声音定位、麦克风、舒适度（待模拟回答确认）", "Positional audio, mic, comfort (pending answers)") },
        { label: b("购买动机", "Motivation"), value: scenario.zh === PENDING.zh ? PENDING : b(`提升${scenario.zh}体验`, `Better ${scenario.en} experience`) },
        { label: b("消费关注因素", "Consumer concerns"), value: b("价格、口碑、售后", "Price, reviews, support") },
      ];
}

/** Product research builds on needs: same mode's products, each with answer-derived traits. */
export function productStage(c: ResearchContext) {
  return c.identified_products.map((p) => {
    const reasons = c.research_results.flatMap((r) => r.reasons.filter((x) => x.brand === p.brand).map((x) => x.text));
    const uniq = [...new Map(reasons.map((x) => [x.zh, x])).values()];
    const price = c.research_results.find((r) => r.price && r.mentioned.includes(p.brand))?.price;
    const brand = c.identified_brands.find((x) => x.brand === p.brand);
    return { ...p, traits: uniq, price: price ?? b("待核验", "To verify"), mentioned: brand?.mentioned ?? 0, recommended: brand?.recommended ?? 0 };
  });
}

/** Brand & reputation analysis reads the brands identified in product research. */
export function reputationStage(c: ResearchContext) {
  return productStage(c).map((p) => {
    const brand = c.identified_brands.find((x) => x.brand === p.brand);
    const dims = c.research_mode === "b2b"
      ? [b("品牌实力", "Brand strength"), b("企业资质", "Credentials"), b("行业信誉", "Industry reputation"), b("公开项目", "Public projects"), b("服务能力", "Service capability")]
      : [b("品牌知名度", "Awareness"), b("用户评价", "User reviews"), b("产品口碑", "Product reputation"), b("品牌形象", "Brand image"), b("用户反馈", "User feedback")];
    return { brand: p.brand, product: p.product, source: p.source, cited: brand?.cited ?? 0, mentioned: p.mentioned, recommended: p.recommended, traits: p.traits, dims };
  });
}

/** Decision combines needs, products and reputation with a fixed demo rule: recommended×2 + mentioned + cited. */
export function decisionStage(c: ResearchContext) {
  const rep = reputationStage(c);
  const ranked = rep.map((r) => ({ ...r, score: r.recommended * 2 + r.mentioned + r.cited })).sort((a, z) => z.score - a.score);
  const ready = c.research_results.length > 0;
  const top = ready ? ranked[0] : undefined;
  const risks = c.research_mode === "b2b"
    ? [b("荷载参数与认证需以官网规格书核验", "Verify load specs and certifications against spec sheets"), b("缺少真实 AI 引用记录与真实采购商行为数据", "No real AI citation records or buyer behaviour data"), b("价格与交付周期待供应商报价确认", "Price and lead time pending supplier quotes")]
    : [b("价格和型号需以官网或零售渠道核验", "Verify prices and models on official or retail sites"), b("推荐理由来自模拟回答，不代表真实用户评价", "Reasons come from simulated answers, not real reviews")];
  const dims = c.research_mode === "b2b"
    ? [b("技术参数", "Technical specs"), b("企业资质", "Credentials"), b("交付能力", "Delivery"), b("采购成本", "Cost"), b("售后服务", "After-sales")]
    : [b("产品功能", "Features"), b("预算匹配", "Budget fit"), b("口碑", "Reputation"), b("使用体验", "Experience")];
  return { ready, ranked, top, risks, dims, budget: c.budget };
}
