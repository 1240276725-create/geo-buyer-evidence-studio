// Deterministic rules shared by all modules. No AI-generated prices or metrics.
import type {
  Evidence,
  PlatformRow,
  QuoteConfig,
  QuoteServiceKey,
  VerificationStatus,
} from "./geo-data";
import { DEFAULT_QUOTE, SERVICE_CATALOG } from "./geo-data";
import { AI_PLATFORMS, type PlatformId } from "./diagnosis-platforms";

export const PRICE_PER_PAGE = 180;
export const PRICE_PER_WEEK = 12000;
/** Provisional service demo rates, not AI vendors' official prices. */
export const MONITORING_WEEKLY_PRICES: Record<PlatformId, number> = {
  chatgpt: 5000,
  gemini: 4500,
  "google-search": 7000,
  claude: 5500,
  perplexity: 6000,
  copilot: 4000,
  deepseek: 2500,
  doubao: 3000,
  qwen: 2800,
  kimi: 3200,
  ernie: 3500,
  yuanbao: 3300,
  glm: 2600,
};

export function quoteMonitoringModels(config: QuoteConfig) {
  const selected = new Set(config.monitoringPlatforms ?? DEFAULT_QUOTE.monitoringPlatforms ?? []);
  return AI_PLATFORMS.filter((model) => selected.has(model.id)).map((model) => ({
    ...model,
    weeklyPrice: MONITORING_WEEKLY_PRICES[model.id],
    amount: MONITORING_WEEKLY_PRICES[model.id] * toCount(config.weeks),
  }));
}
export const NO_DATA = "暂无有效数据";

const isCount = (n: number) => Number.isSafeInteger(n) && n >= 0;
const COUNT_KEYS = [
  "queries",
  "answers",
  "brand",
  "competitor",
  "brandRecommended",
  "brandCited",
  "competitorRecommended",
  "competitorCited",
] as const;

/** Rate in percent, or null when it cannot be computed. */
export function mentionRate(mentions: number, answers: number): number | null {
  if (!isCount(mentions) || !isCount(answers) || answers === 0 || mentions > answers) return null;
  return (mentions / answers) * 100;
}

export function formatRate(rate: number | null): string {
  return rate === null ? NO_DATA : `${Number(rate.toFixed(1))}%`;
}

export function rowErrors(row: PlatformRow): string[] {
  const errors: string[] = [];
  if (COUNT_KEYS.some((key) => !isCount(row[key]))) errors.push("监测数量必须为非负整数");
  if (row.answers > row.queries) errors.push("有效回答数不能大于发起查询数");
  const comparisons: Array<[number, string]> = [
    [row.brand, "Allshelter提及数"],
    [row.competitor, "ClearSpan 提及数"],
    [row.brandRecommended, "Allshelter推荐数"],
    [row.brandCited, "Allshelter引用数"],
    [row.competitorRecommended, "ClearSpan 推荐数"],
    [row.competitorCited, "ClearSpan 引用数"],
  ];
  comparisons.forEach(([value, label]) => {
    if (value > row.answers) errors.push(`${label}不能大于有效回答数`);
  });
  return errors;
}

export type RateResult = PlatformRow & {
  errors: string[];
  brandRate: number | null;
  competitorRate: number | null;
  brandRecommendRate: number | null;
  brandCitationRate: number | null;
  competitorRecommendRate: number | null;
  competitorCitationRate: number | null;
};

export function sumRows(rows: PlatformRow[]): PlatformRow {
  return rows.reduce<PlatformRow>(
    (acc, row) => {
      COUNT_KEYS.forEach((key) => {
        acc[key] += row[key];
      });
      return acc;
    },
    {
      platform: "整体监测样本",
      queries: 0,
      answers: 0,
      brand: 0,
      competitor: 0,
      brandRecommended: 0,
      brandCited: 0,
      competitorRecommended: 0,
      competitorCited: 0,
    },
  );
}

function rates(row: PlatformRow, errors: string[]) {
  const rate = (value: number) => (errors.length ? null : mentionRate(value, row.answers));
  return {
    brandRate: rate(row.brand),
    competitorRate: rate(row.competitor),
    brandRecommendRate: rate(row.brandRecommended),
    brandCitationRate: rate(row.brandCited),
    competitorRecommendRate: rate(row.competitorRecommended),
    competitorCitationRate: rate(row.competitorCited),
  };
}

export function diagnose(rows: PlatformRow[]) {
  const platforms: RateResult[] = rows.map((row) => {
    const errors = rowErrors(row);
    return { ...row, errors, ...rates(row, errors) };
  });
  const total = sumRows(rows);
  const errors = platforms.flatMap((p) => p.errors.map((e) => `${p.platform}：${e}`));
  // Overall = summed numerator / summed denominator, never an average of percentages.
  const overall: RateResult = { ...total, errors, ...rates(total, errors) };
  return { platforms, overall, errors, conclusions: buildConclusions(platforms, overall) };
}

export type DiagnosisResult = ReturnType<typeof diagnose>;

function buildConclusions(platforms: RateResult[], overall: RateResult): string[] {
  if (overall.brandRate === null || overall.competitorRate === null)
    return ["当前没有可用于品牌表现诊断的有效监测数据。"];
  const out: string[] = [];
  const mentioned = platforms.filter((p) => p.brand > 0).map((p) => p.platform);
  const presence =
    mentioned.length === platforms.length
      ? `Allshelter在 ${platforms.map((p) => p.platform).join(" 和 ")} 上均有提及`
      : mentioned.length === 0
        ? "Allshelter在各监测平台上均未被提及"
        : `Allshelter仅在 ${mentioned.join("、")} 上有提及`;
  const relation =
    overall.brandRate < overall.competitorRate
      ? "低于"
      : overall.brandRate > overall.competitorRate
        ? "高于"
        : "持平于";
  out.push(
    `${presence}，整体提及率为 ${formatRate(overall.brandRate)}，${relation}ClearSpan 的 ${formatRate(overall.competitorRate)}。`,
  );
  out.push(
    `整体推荐率为 ${formatRate(overall.brandRecommendRate)}，引用率为 ${formatRate(overall.brandCitationRate)}；ClearSpan 分别为 ${formatRate(overall.competitorRecommendRate)} 和 ${formatRate(overall.competitorCitationRate)}。`,
  );
  if (overall.brandRate < overall.competitorRate)
    out.push(
      "当前演示样本显示品牌可见度与竞品存在差距，需将差距转为待核验命题，而非推断市场因果关系。",
    );
  else out.push("当前演示样本中的品牌曝光不低于ClearSpan，可持续按统一口径复核。");
  return out;
}

export type ResearchClaim = {
  id: string;
  title: string;
  detail: string;
  kind: "ai-metric" | "buyer-behavior";
  evidenceRequirement: string;
};

export function buildResearchClaims(result: DiagnosisResult): ResearchClaim[] {
  const o = result.overall;
  return [
    {
      id: "visibility-gap",
      title: "Allshelter AI 可见度是否低于竞品？",
      detail: `演示样本：Allshelter整体提及率 ${formatRate(o.brandRate)}，ClearSpan ${formatRate(o.competitorRate)}。`,
      kind: "ai-metric",
      evidenceRequirement:
        "需原始测试问题、模型回答、采样记录与统一统计口径；行业报告不能验证此命题。",
    },
    {
      id: "recommendation-gap",
      title: "Allshelter AI 推荐表现是否存在差距？",
      detail: `演示样本：Allshelter整体推荐率 ${formatRate(o.brandRecommendRate)}，ClearSpan ${formatRate(o.competitorRecommendRate)}。`,
      kind: "ai-metric",
      evidenceRequirement: "需核验推荐识别规则及逐条原始回答，不能以提及率代替推荐率。",
    },
    {
      id: "citation-gap",
      title: "Allshelter是否缺少可引用的信息来源？",
      detail: `演示样本：Allshelter整体引用率 ${formatRate(o.brandCitationRate)}，ClearSpan ${formatRate(o.competitorCitationRate)}。`,
      kind: "ai-metric",
      evidenceRequirement: "需逐条检查引用链接、来源类型和有效回答，并核对品牌信息覆盖情况。",
    },
    {
      id: "buyer-ai",
      title: "目标工业采购人群是否使用 AI 寻找或筛选供应商？",
      detail: "重点核验 40–60 岁、目标行业及实际采购行为，不能由一般 B2B 趋势直接外推。",
      kind: "buyer-behavior",
      evidenceRequirement:
        "可使用行业报告、访谈、公开买家讨论和原始 AI 回答，但必须说明人群与行为边界。",
    },
  ];
}

export function claimVerification(claimId: string, evidence: Evidence[]): VerificationStatus {
  const linked = evidence.filter((e) => e.claimId === claimId && e.type !== "gap");
  if (linked.some((e) => e.status === "contradicted")) return "contradicted";
  if (!linked.length) return "unverified";
  const claimIsMetric = claimId !== "buyer-ai";
  const fullySupported = linked.some(
    (e) =>
      e.status === "supported" &&
      e.type === "direct" &&
      (!claimIsMetric || e.sourceType === "AI 搜索原始回答"),
  );
  return fullySupported ? "supported" : "partial";
}

export type ValidationRule = {
  name: string;
  description: string;
  check: string;
  pass: boolean;
  issues: string[];
};

export function validationRules(rows: PlatformRow[]): ValidationRule[] {
  const t = sumRows(rows);
  const allInts = rows.every((r) => COUNT_KEYS.every((key) => isCount(r[key])));
  const intIssue = allInts ? [] : ["监测数量必须为非负整数"];
  const answerIssues = rows
    .filter((r) => r.answers > r.queries)
    .map((r) => `${r.platform} 有效回答数 ${r.answers} 大于发起查询数 ${r.queries}`);
  const mentionIssues = rows.flatMap((r) =>
    rowErrors(r)
      .filter((e) => e.includes("不能大于有效回答数"))
      .map((e) => `${r.platform} ${e}`),
  );
  const zero = rows.filter((r) => r.answers === 0);
  const anyAbnormal = answerIssues.length > 0 || mentionIssues.length > 0;
  const ob = anyAbnormal || !allInts ? null : mentionRate(t.brand, t.answers);
  const oc = anyAbnormal || !allInts ? null : mentionRate(t.competitor, t.answers);
  return [
    {
      name: "有效回答数 ≤ 发起查询数",
      description: "检查有效回答数量是否超过发起查询数量。",
      check: `本次检查：${rows.map((r) => `${r.platform} ${r.answers} ≤ ${r.queries}`).join("；")}。`,
      pass: allInts && !answerIssues.length,
      issues: allInts ? answerIssues : intIssue,
    },
    {
      name: "识别数量 ≤ 有效回答数",
      description: "提及、推荐与引用数量均不得超过有效回答数量。",
      check: `本次检查：Allshelter提及 ${t.brand}、推荐 ${t.brandRecommended}、引用 ${t.brandCited}；有效回答 ${t.answers}。`,
      pass: allInts && !mentionIssues.length,
      issues: allInts ? mentionIssues : intIssue,
    },
    {
      name: "有效回答数为 0 时不计算比率",
      description: `当有效回答数为 0 时显示「${NO_DATA}」，不得除以 0。`,
      check: zero.length
        ? `本次检查：${zero.map((r) => r.platform).join("、")} 有效回答数为 0，已跳过比率计算。`
        : "本次检查：各平台有效回答数均大于 0。",
      pass: allInts,
      issues: intIssue,
    },
    {
      name: "失败记录不计入有效回答数",
      description: "失败、超时或空回答只计入发起查询数，不进入比率分母。",
      check: `本次检查：共发起查询 ${t.queries} 次，${t.answers} 条有效回答进入分母，${Math.max(0, t.queries - t.answers)} 条失败或空回答仅计入查询数。`,
      pass: allInts && t.answers <= t.queries,
      issues: allInts ? (t.answers > t.queries ? ["有效回答总数大于发起查询总数"] : []) : intIssue,
    },
    {
      name: "整体比率按汇总分子和分母计算",
      description: "不允许直接平均不同平台的百分比。",
      check: `Allshelter：(${rows.map((r) => r.brand).join("+")})/(${rows.map((r) => r.answers).join("+")})=${formatRate(ob)}。ClearSpan：(${rows.map((r) => r.competitor).join("+")})/(${rows.map((r) => r.answers).join("+")})=${formatRate(oc)}。`,
      pass: allInts && !anyAbnormal,
      issues: [...intIssue, ...(anyAbnormal ? ["存在数据异常，整体比率已暂停计算"] : [])],
    },
  ];
}

export function toCount(n: number): number {
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
}

export type QuoteLine = {
  key: QuoteServiceKey;
  name: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  amount: number;
  detail: string;
  delivery: string;
  acceptance: string;
  duration: string;
};

/** Scope-only presentation excludes legacy catalogue selections, including archived ones. */
export function scopeQuoteConfig(config: QuoteConfig): QuoteConfig {
  return { ...config, monitoringPlatforms: quoteMonitoringModels(config).map((model) => model.id), selectedServices: ["content", "monitoring"] };
}

export function calcQuote(config: QuoteConfig) {
  const scenes = toCount(config.scenes);
  const weeks = toCount(config.weeks);
  const languageCount = new Set(config.languages).size;
  const pages = scenes * languageCount;
  const contentFee = pages * PRICE_PER_PAGE;
  const monitoringModels = quoteMonitoringModels(config);
  const monitoringWeeklyPrice = monitoringModels.reduce((sum, model) => sum + model.weeklyPrice, 0);
  const monitoringFee = weeks * monitoringWeeklyPrice;
  const selected = new Set(config.selectedServices);
  const lines: QuoteLine[] = [];
  SERVICE_CATALOG.forEach((service) => {
    if (!selected.has(service.key)) return;
    const quantity =
      service.key === "content"
        ? pages
        : service.key === "monitoring"
          ? weeks
          : toCount(config.serviceQuantities[service.key]);
    const detail =
      service.key === "content"
        ? `${scenes} 个场景 × ${languageCount} 个语种`
        : service.key === "monitoring"
          ? `${weeks} 周 · ${monitoringModels.map((model) => model.name).join(" / ") || "未选择 AI 模型"}`
          : `${quantity} ${service.unit}`;
    const unitPrice = service.key === "monitoring" ? monitoringWeeklyPrice : service.unitPrice;
    lines.push({ ...service, unitPrice, quantity, amount: quantity * unitPrice, detail });
  });
  return {
    scenes,
    weeks,
    languageCount,
    pages,
    contentFee,
    monitoringFee,
    monitoringWeeklyPrice,
    monitoringModels,
    prAmount: null as number | null,
    lines,
    subtotal: lines.reduce((sum, line) => sum + line.amount, 0),
  };
}

export function recommendServices(
  monitoring: PlatformRow[],
  evidence: Evidence[],
  config: QuoteConfig,
) {
  const result = diagnose(monitoring);
  const o = result.overall;
  const recommendations: Array<{ key: QuoteServiceKey; reason: string }> = [];
  if (result.errors.length || (o.brandRate ?? 0) < (o.competitorRate ?? 0))
    recommendations.push({
      key: "diagnosis",
      reason: "品牌表现存在差距或数据异常，需要先统一诊断口径。",
    });
  if ((o.brandCitationRate ?? 0) < (o.competitorCitationRate ?? 0))
    recommendations.push({
      key: "knowledge",
      reason: "引用表现存在差距，建议先补齐品牌事实与标准信息源。",
    });
  if (config.scenes > 0)
    recommendations.push({
      key: "content",
      reason: `已配置 ${config.scenes} 个采购场景，可转化为场景内容建设。`,
    });
  if (evidence.some((e) => e.type === "gap"))
    recommendations.push({
      key: "thirdParty",
      reason: "仍有证据缺口，建议补充独立第三方资料；这不代表缺口已被解决。",
    });
  if (config.weeks > 0)
    recommendations.push({
      key: "monitoring",
      reason: `已配置 ${config.weeks} 周监测周期，用于按统一口径复核变化。`,
    });
  return recommendations;
}

export function formatYuan(n: number): string {
  return `${n.toLocaleString("zh-CN")} 元`;
}

export function groupEvidence(evidence: Evidence[]) {
  return {
    direct: evidence.filter((e) => e.type === "direct"),
    indirect: evidence.filter((e) => e.type === "indirect"),
    gap: evidence.filter((e) => e.type === "gap"),
  };
}

/** Transparent frontend fixtures, never real platform responses. Counts are derived from each record. */
export function buildDemoDiagnosis(
  setup: import("./diagnosis-platforms").DiagnosisSetup,
  brand: string,
) {
  const samples: import("./geo-data").AiAnswerSample[] = [];
  const rows: PlatformRow[] = [];
  setup.platforms.forEach((id, platformIndex) => {
    const product = AI_PLATFORMS.find((item) => item.id === id);
    if (!product) return;
    setup.questions
      .filter((q) => q.zh.trim() || q.en.trim())
      .forEach((question, questionIndex) => {
        for (let repeat = 0; repeat < 4; repeat++) {
          const seed = platformIndex + questionIndex + repeat;
          const valid = !(questionIndex === 0 && repeat === 3);
          const brandMentioned = valid && seed % 3 !== 0;
          const brandRecommended = brandMentioned && seed % 2 === 0;
          const brandCited = brandMentioned && seed % 4 === 0;
          const matches = setup.competitors
            .filter((c) => c.name.trim())
            .map((c, i) => ({
              ...c,
              mentioned: valid && (seed + i) % 4 !== 0,
              recommended: valid && (seed + i) % 4 !== 0 && (seed + i) % 3 === 0,
            }));
          const named = matches
            .filter((c) => c.mentioned)
            .map((c) => c.name)
            .join(", ");
          samples.push({
            id: `demo-${id}-${question.id}-${repeat}`,
            platform: product.name,
            question: question.zh || question.en,
            questionEn: question.en || question.zh,
            answer: valid
              ? `演示回答：${brandMentioned ? `提及 ${brand}` : "未提及Allshelter"}；${brandRecommended ? "明确推荐Allshelter" : "未推荐Allshelter"}。竞品提及：${named || "无"}。请核验跨度、抗风雪要求、安装周期及当地规范。`
              : "演示失败记录：空回答，不计入有效回答。",
            answerEn: valid
              ? `Demo answer: ${brandMentioned ? `mentions ${brand}` : "does not mention the brand"}; ${brandRecommended ? "explicitly recommends the brand" : "does not recommend the brand"}. Competitors mentioned: ${named || "none"}. Verify span, wind and snow requirements, installation time and local regulations.`
              : "Demo failure record: empty answer, excluded from valid answers.",
            sampledAt: "Demo",
            buyerStage: "演示采购场景",
            brandMentioned,
            brandRecommended,
            brandCited,
            competitorMentioned: matches[0]?.mentioned ?? false,
            informationAccuracy: "待企业核验",
            coverage: "演示采购场景",
            valid,
            competitorMatches: matches,
          });
        }
      });
    const records = samples.filter((s) => s.platform === product.name);
    rows.push({
      platform: product.name,
      queries: records.length,
      answers: records.filter((s) => s.valid).length,
      brand: records.filter((s) => s.brandMentioned).length,
      brandRecommended: records.filter((s) => s.brandRecommended).length,
      brandCited: records.filter((s) => s.brandCited).length,
      competitor: records.filter((s) => s.competitorMentioned).length,
      competitorRecommended: records.filter((s) => s.competitorMatches?.[0]?.recommended).length,
      competitorCited: 0,
    });
  });
  return { samples, rows };
}

export function competitorRanking(
  rows: PlatformRow[],
  samples: import("./geo-data").AiAnswerSample[],
  competitors: Array<{ id: string; name: string }>,
) {
  const total = sumRows(rows);
  const records = samples.filter((s) => rows.some((row) => row.platform === s.platform));
  return competitors
    .map((competitor, index) => {
      const hasRecords = records.some((s) =>
        s.competitorMatches?.some((c) => c.id === competitor.id),
      );
      const mentions =
        index === 0
          ? total.competitor
          : records.filter((s) =>
              s.competitorMatches?.some((c) => c.id === competitor.id && c.mentioned),
            ).length;
      const recommendations =
        index === 0
          ? total.competitorRecommended
          : records.filter((s) =>
              s.competitorMatches?.some((c) => c.id === competitor.id && c.recommended),
            ).length;
      return {
        ...competitor,
        mentions,
        recommendations,
        mentionRate: index === 0 || hasRecords ? mentionRate(mentions, total.answers) : null,
        recommendationRate:
          index === 0 || hasRecords ? mentionRate(recommendations, total.answers) : null,
      };
    })
    .sort((a, b) => (b.mentionRate ?? -1) - (a.mentionRate ?? -1));
}
