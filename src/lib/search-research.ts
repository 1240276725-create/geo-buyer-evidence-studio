// AI Search & Decision Research: one shared research flow for B2B buyer and B2C consumer modes.
// All AI answers here are simulated demo fixtures; no live AI platform is called.
import type { Evidence } from "./geo-data";

export type ResearchMode = "b2b" | "b2c";
export type SearchPlatform = "ChatGPT" | "Gemini" | "Google AI" | "DeepSeek";
export const SEARCH_PLATFORMS: SearchPlatform[] = ["ChatGPT", "Gemini", "Google AI", "DeepSeek"];

export type Bi = { zh: string; en: string };
export type SourceRef = { title: string; url: string; kind: "official" | "industry"; note: Bi };
export type SearchQuestion = {
  id: string;
  q: Bi;
  answer: Bi;
  mentioned: string[];
  recommended: string[];
  reasons: Array<{ brand: string; text: Bi }>;
  sources: SourceRef[];
  factors: Bi[];
  price?: Bi;
};

export const DIMENSIONS: Record<ResearchMode, Bi[]> = {
  b2b: [
    { zh: "供应商推荐", en: "Supplier recommendations" },
    { zh: "技术参数", en: "Technical specifications" },
    { zh: "企业资质", en: "Company credentials" },
    { zh: "交付能力", en: "Delivery capability" },
    { zh: "采购成本", en: "Procurement cost" },
    { zh: "行业标准", en: "Industry standards" },
    { zh: "售后服务", en: "After-sales service" },
  ],
  b2c: [
    { zh: "商品及品牌推荐", en: "Product & brand recommendations" },
    { zh: "产品功能", en: "Product features" },
    { zh: "品牌口碑", en: "Brand reputation" },
    { zh: "使用体验", en: "User experience" },
    { zh: "商品价格", en: "Price" },
    { zh: "性价比", en: "Value for money" },
    { zh: "售后及用户评价", en: "Support & user reviews" },
  ],
};

const ALL = { title: "Allshelter 官网", url: "https://www.allshelterusa.com/", kind: "official", note: { zh: "品牌官网公开产品信息（待核验）", en: "Brand website product information (to verify)" } } as const;
const CS = { title: "ClearSpan 官网", url: "https://www.clearspan.com/", kind: "official", note: { zh: "竞品官网公开产品信息（待核验）", en: "Competitor website product information (to verify)" } } as const;
const ASCE = { title: "ASCE 7 荷载标准", url: "https://www.asce.org/publications-and-news/asce-7", kind: "industry", note: { zh: "风/雪荷载行业规范，不证明品牌表现", en: "Wind/snow load standard; does not prove brand performance" } } as const;
const SS = { title: "SteelSeries 官网", url: "https://steelseries.com/", kind: "official", note: { zh: "品牌官网产品介绍（待核验）", en: "Brand product pages (to verify)" } } as const;
const HX = { title: "HyperX 官网", url: "https://hyperx.com/", kind: "official", note: { zh: "品牌官网产品介绍（待核验）", en: "Brand product pages (to verify)" } } as const;
const LG = { title: "Logitech G 官网", url: "https://www.logitechg.com/", kind: "official", note: { zh: "品牌官网产品介绍（待核验）", en: "Brand product pages (to verify)" } } as const;

export const CASES: Record<ResearchMode, { title: Bi; need: Bi; brands: string[]; questions: SearchQuestion[] }> = {
  b2b: {
    title: { zh: "Allshelter 工业篷房（美国）", en: "Allshelter industrial shelters (US)" },
    need: { zh: "寻找美国工业集装箱篷房供应商", en: "Find US industrial container shelter suppliers" },
    brands: ["Allshelter", "ClearSpan"],
    questions: [
      { id: "b1", q: { zh: "美国有哪些工业集装箱篷房供应商？", en: "Which industrial container shelter suppliers are available in the US?" },
        answer: { zh: "模拟回答：常被列出的供应商包括 ClearSpan，并提到 Allshelter 等集装箱篷房品牌。建议比较跨度、结构材料、安装方式和交付周期。", en: "Simulated: commonly listed suppliers include ClearSpan, with Allshelter mentioned among container shelter brands. Compare span, materials, installation and lead time." },
        mentioned: ["ClearSpan", "Allshelter"], recommended: ["ClearSpan"],
        reasons: [{ brand: "ClearSpan", text: { zh: "产品线与行业应用信息较完整", en: "Broader product line and application information" } }, { brand: "Allshelter", text: { zh: "被提及但缺少技术说明与引用", en: "Mentioned but lacks technical detail and citations" } }],
        sources: [CS, ALL], factors: [{ zh: "供应商覆盖范围", en: "Supplier coverage" }, { zh: "交付周期", en: "Lead time" }] },
      { id: "b2", q: { zh: "企业采购商选择集装箱篷房时需要考虑哪些因素？", en: "What should industrial buyers consider when choosing a container shelter?" },
        answer: { zh: "模拟回答：应关注结构荷载、篷布材料与防火等级、安装与拆除、认证资质、质保和售后服务。回答未点名具体品牌。", en: "Simulated: consider structural loads, fabric and fire rating, installation, certifications, warranty and service. No brand named." },
        mentioned: [], recommended: [], reasons: [], sources: [ASCE],
        factors: [{ zh: "结构荷载", en: "Structural loads" }, { zh: "企业资质与认证", en: "Credentials & certifications" }, { zh: "售后与质保", en: "Service & warranty" }] },
      { id: "b3", q: { zh: "Allshelter 和 ClearSpan 在产品特点及结构性能方面有什么区别？", en: "How do Allshelter and ClearSpan compare in terms of product features and structural performance?" },
        answer: { zh: "模拟回答：ClearSpan 的公开资料覆盖多种织物建筑类型；Allshelter 聚焦集装箱篷房。两者具体荷载参数需以官网规格书核验。", en: "Simulated: ClearSpan's public material covers many fabric building types; Allshelter focuses on container shelters. Load specs must be verified against official spec sheets." },
        mentioned: ["Allshelter", "ClearSpan"], recommended: [],
        reasons: [{ brand: "Allshelter", text: { zh: "集装箱篷房专项定位", en: "Container shelter specialisation" } }, { brand: "ClearSpan", text: { zh: "产品类型更多", en: "Wider product range" } }],
        sources: [ALL, CS], factors: [{ zh: "技术参数", en: "Technical specs" }, { zh: "产品适用场景", en: "Application fit" }] },
      { id: "b4", q: { zh: "采购商需要考虑哪些风荷载和雪荷载要求？", en: "What wind and snow load requirements should buyers consider?" },
        answer: { zh: "模拟回答：应按项目所在地规范确定设计风速与地面雪荷载，常参考 ASCE 7，并要求供应商提供工程计算或认证文件。", en: "Simulated: determine design wind speed and ground snow load per local code, often referencing ASCE 7, and request engineering calculations from suppliers." },
        mentioned: [], recommended: [], reasons: [], sources: [ASCE],
        factors: [{ zh: "行业标准", en: "Industry standards" }, { zh: "工程计算文件", en: "Engineering documentation" }] },
      { id: "b5", q: { zh: "哪家供应商更适合工业仓储应用，性价比更高？", en: "Which supplier offers better value for industrial storage applications?" },
        answer: { zh: "模拟回答：回答倾向推荐 ClearSpan，理由是案例与资料更丰富；Allshelter 被提及为集装箱场景备选，但缺少价格与案例信息。", en: "Simulated: leans towards ClearSpan for richer cases and material; Allshelter mentioned as a container option but lacks pricing and case information." },
        mentioned: ["ClearSpan", "Allshelter"], recommended: ["ClearSpan"],
        reasons: [{ brand: "ClearSpan", text: { zh: "案例与公开资料更丰富", en: "More cases and public material" } }, { brand: "Allshelter", text: { zh: "缺少价格与案例信息", en: "Missing pricing and case information" } }],
        sources: [CS], factors: [{ zh: "采购成本", en: "Procurement cost" }, { zh: "交付能力", en: "Delivery capability" }] },
    ],
  },
  b2c: {
    title: { zh: "游戏耳机购买决策", en: "Gaming headset purchase decision" },
    need: { zh: "我想购买一款适合 FPS 游戏的耳机，预算不超过 300 美元。", en: "I want a headset for FPS games, budget up to $300." },
    brands: ["SteelSeries", "HyperX", "Logitech"],
    questions: [
      { id: "c1", q: { zh: "有哪些适合 FPS 游戏的耳机？", en: "What are the best gaming headsets for FPS games?" },
        answer: { zh: "模拟回答：常被推荐的有 SteelSeries Arctis Nova 系列、HyperX Cloud 系列和 Logitech G Pro X 系列，重点看声场定位、麦克风和佩戴舒适度。", en: "Simulated: often recommended are SteelSeries Arctis Nova, HyperX Cloud and Logitech G Pro X series; focus on positional audio, mic and comfort." },
        mentioned: ["SteelSeries", "HyperX", "Logitech"], recommended: ["SteelSeries", "HyperX", "Logitech"],
        reasons: [{ brand: "SteelSeries", text: { zh: "声场定位", en: "Positional audio" } }, { brand: "HyperX", text: { zh: "佩戴舒适", en: "Comfort" } }, { brand: "Logitech", text: { zh: "电竞取向", en: "Esports focus" } }],
        sources: [SS, HX, LG], factors: [{ zh: "声音定位", en: "Positional audio" }, { zh: "舒适度", en: "Comfort" }] },
      { id: "c2", q: { zh: "300 美元以内最值得购买的游戏耳机有哪些？", en: "Which gaming headset is worth buying under $300?" },
        answer: { zh: "模拟回答：三个品牌均有 300 美元以内型号，回答给出的价格区间仅为示意，需以官网或零售价核验。", en: "Simulated: all three brands have models under $300; price ranges are illustrative and must be checked against official or retail prices." },
        mentioned: ["HyperX", "SteelSeries", "Logitech"], recommended: ["HyperX", "SteelSeries"],
        reasons: [{ brand: "HyperX", text: { zh: "价位覆盖较广", en: "Wide price coverage" } }, { brand: "SteelSeries", text: { zh: "中高端功能", en: "Mid-to-high features" } }],
        sources: [HX, SS], factors: [{ zh: "商品价格", en: "Price" }, { zh: "性价比", en: "Value for money" }],
        price: { zh: "约 100–300 美元（模拟，待核验）", en: "≈ $100–300 (simulated, to verify)" } },
      { id: "c3", q: { zh: "SteelSeries、HyperX 和 Logitech 的游戏耳机有什么区别？", en: "How do SteelSeries, HyperX and Logitech gaming headsets compare?" },
        answer: { zh: "模拟回答：SteelSeries 侧重软件调音与无线，HyperX 侧重舒适与耐用，Logitech 侧重电竞麦克风与轻量化。具体参数需核验。", en: "Simulated: SteelSeries emphasises software EQ and wireless, HyperX comfort and durability, Logitech esports mic and light weight. Specs to verify." },
        mentioned: ["SteelSeries", "HyperX", "Logitech"], recommended: [],
        reasons: [{ brand: "SteelSeries", text: { zh: "软件与无线", en: "Software & wireless" } }, { brand: "HyperX", text: { zh: "舒适耐用", en: "Comfort & durability" } }, { brand: "Logitech", text: { zh: "麦克风与轻量", en: "Mic & weight" } }],
        sources: [SS, HX, LG], factors: [{ zh: "产品功能", en: "Features" }, { zh: "品牌口碑", en: "Brand reputation" }] },
      { id: "c4", q: { zh: "哪款游戏耳机的麦克风质量和佩戴舒适度最好？", en: "Which gaming headset offers the best microphone quality and comfort?" },
        answer: { zh: "模拟回答：回答推荐 Logitech 的麦克风表现和 HyperX 的佩戴舒适度，但未给出可核验的测试来源。", en: "Simulated: recommends Logitech for mic and HyperX for comfort, without verifiable test sources." },
        mentioned: ["Logitech", "HyperX"], recommended: ["Logitech", "HyperX"],
        reasons: [{ brand: "Logitech", text: { zh: "麦克风", en: "Microphone" } }, { brand: "HyperX", text: { zh: "舒适度", en: "Comfort" } }],
        sources: [], factors: [{ zh: "使用体验", en: "User experience" }, { zh: "麦克风质量", en: "Mic quality" }] },
      { id: "c5", q: { zh: "购买游戏耳机时应该关注哪些因素？", en: "What should I consider when buying a gaming headset?" },
        answer: { zh: "模拟回答：关注声音定位、麦克风、舒适度、连接方式、续航、价格和售后保修，并参考用户评价。", en: "Simulated: consider positional audio, mic, comfort, connectivity, battery, price, warranty and user reviews." },
        mentioned: [], recommended: [], reasons: [], sources: [],
        factors: [{ zh: "售后及用户评价", en: "Support & reviews" }, { zh: "连接与续航", en: "Connectivity & battery" }] },
    ],
  },
};

export type SearchRun = { questionId: string; platform: SearchPlatform; mode: ResearchMode };
export type SearchResult = SearchQuestion & { platform: SearchPlatform; citedSources: SourceRef[]; simulated: true };

/** Deterministic simulated answer for one platform; DeepSeek fixtures carry no cited links. */
export function simulateAnswer(mode: ResearchMode, questionId: string, platform: SearchPlatform): SearchResult | null {
  const q = CASES[mode].questions.find((x) => x.id === questionId);
  if (!q) return null;
  const citedSources = platform === "DeepSeek" ? [] : platform === "Google AI" ? q.sources : q.sources.slice(0, 1);
  return { ...q, platform, citedSources, simulated: true };
}

export function summarize(mode: ResearchMode, results: SearchResult[]) {
  const brands = CASES[mode].brands.map((b) => ({
    brand: b,
    mentioned: results.filter((r) => r.mentioned.includes(b)).length,
    recommended: results.filter((r) => r.recommended.includes(b)).length,
    cited: results.filter((r) => r.citedSources.some((s) => s.title.startsWith(b))).length,
  }));
  const factors = [...new Map(results.flatMap((r) => r.factors).map((f) => [f.zh, f])).values()];
  const sources = [...new Map(results.flatMap((r) => r.citedSources).map((s) => [s.url, s])).values()];
  return { total: results.length, brands, factors, sources };
}

export const SEARCH_EVIDENCE_PREFIX = "c-link-sr-";

/** Converts a B2B research run into B-side evidence. Direct = official sites, indirect = industry standards, gap = simulated answers. Never "supported". */
export function searchToEvidence(results: SearchResult[], claimIds: { metric: string; buyer: string }, now: string): Evidence[] {
  const date = now.slice(0, 10);
  const s = summarize("b2b", results);
  const base = { collectedAt: date, date: "", audience: "美国工业篷房采购商（模拟场景）", reliability: "待核验", relevance: "高", recency: "当前" };
  const out: Evidence[] = s.sources.map((src, i) => ({
    ...base,
    id: `${SEARCH_EVIDENCE_PREFIX}${src.kind}-${i}`,
    title: src.title,
    source: src.title,
    sourceType: src.kind === "official" ? "官网公开资料" : "行业规范",
    url: src.url,
    excerpt: src.note.zh,
    conclusion: src.kind === "official" ? "公开产品信息可作为品牌/竞品产品与技术说明的来源，内容待人工核验。" : "行业规范说明采购商关注的荷载要求，不证明任何品牌表现。",
    type: src.kind === "official" ? "direct" : "indirect",
    status: src.kind === "official" ? "unverified" : "partial",
    claimId: claimIds.buyer,
    matchReason: src.kind === "official" ? "模拟回答中被引用的官网来源（演示）" : "采购决策因素对应的行业资料",
    supports: src.kind === "official" ? "产品与技术信息来源" : "采购要求背景",
    limitation: "原文未抓取，仅保留来源链接，待核验",
  }));
  out.push({
    ...base,
    id: `${SEARCH_EVIDENCE_PREFIX}gap-ai-citation`,
    title: "缺少真实 AI 引用记录与真实买家行为数据",
    source: "AI 用户搜索与决策研究（模拟）",
    sourceType: "证据缺口",
    url: "",
    excerpt: s.brands.map((b) => `${b.brand} 模拟提及 ${b.mentioned}/${s.total}、推荐 ${b.recommended}、引用 ${b.cited}`).join("；"),
    conclusion: "待补充证据",
    type: "gap",
    status: "unverified",
    claimId: claimIds.metric,
    matchReason: "",
    supports: "",
    limitation: "模拟 AI 回答不能作为真实用户行为或真实 AI 推荐的证据，需真实采样验证",
  });
  return out;
}

export function mergeSearchEvidence(current: Evidence[], returned: Evidence[]) {
  return [...current.filter((e) => !e.id.startsWith(SEARCH_EVIDENCE_PREFIX)), ...returned];
}
