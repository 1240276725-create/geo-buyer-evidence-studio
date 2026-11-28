// Shared data model and explicitly labelled demo data for AI Brand Intelligence Studio.

export type PlatformRow = {
  platform: string;
  queries: number;
  answers: number;
  brand: number;
  competitor: number;
  brandRecommended: number;
  brandCited: number;
  competitorRecommended: number;
  competitorCited: number;
};

export type AiAnswerSample = {
  id: string;
  platform: string;
  question: string;
  answer: string;
  sampledAt: string;
  buyerStage: string;
  brandMentioned: boolean;
  brandRecommended: boolean;
  brandCited: boolean;
  competitorMentioned: boolean;
  informationAccuracy: string;
  coverage: string;
  questionEn?: string;
  answerEn?: string;
  valid?: boolean;
  competitorMatches?: Array<{ id: string; name: string; mentioned: boolean; recommended: boolean }>;
};

export type EvidenceType = "direct" | "indirect" | "gap";
export type VerificationStatus = "supported" | "partial" | "unverified" | "contradicted";

export type Evidence = {
  reliability?: string;
  relevance?: string;
  recency?: string;
  retrievalSourceId?: string;
  id: string;
  title: string;
  source: string;
  sourceType: string;
  url: string;
  date: string;
  collectedAt: string;
  audience: string;
  excerpt: string;
  conclusion: string;
  type: EvidenceType;
  status: VerificationStatus;
  claimId: string;
  matchReason: string;
  supports: string;
  limitation: string;
};

export type PrStatus = "待确认" | "包含" | "不包含";
export type QuoteServiceKey = "diagnosis" | "knowledge" | "content" | "thirdParty" | "monitoring";

export type QuoteConfig = {
  scenes: number;
  languages: string[];
  contentMonths: number;
  weeks: number;
  monitoringPlatforms?: import("./diagnosis-platforms").PlatformId[];
  pr: PrStatus;
  selectedServices: QuoteServiceKey[];
  serviceQuantities: {
    diagnosis: number;
    knowledge: number;
    thirdParty: number;
  };
};

export type CompanyProfile = {
  company: string;
  industry: string;
  market: string;
  product: string;
  audience: string;
  brandName: string;
  competitorName: string;
  owner: string;
  email: string;
};

export type HistorySnapshot = {
  proposalNotes?: Partial<Record<"zh" | "en", Record<string, string>>>;
  researchQuestions?: import("./buyer-research").ResearchQuestion[];
  researchSources?: import("./buyer-research").ResearchSource[];
  researchCompleted?: string[];
  researchSyncSignature?: string;
  id: string;
  name: string;
  savedAt: string;
  project: string;
  profile: CompanyProfile;
  monitoring: PlatformRow[];
  answerSamples: AiAnswerSample[];
  evidence: Evidence[];
  config: QuoteConfig;
  diagnosisSetup?: import("./diagnosis-platforms").DiagnosisSetup;
  reportCompetitors?: import("./diagnosis-platforms").DiagnosisSetup["competitors"];
};

export const LANGUAGE_OPTIONS = ["英语", "西班牙语", "法语", "德语"];
export const CONTENT_MONTH_OPTIONS = [1, 2, 3, 6];
export const PR_OPTIONS: PrStatus[] = ["待确认", "包含", "不包含"];
export const SOURCE_TYPES = [
  "行业报告",
  "行业白皮书",
  "采购平台",
  "企业官网",
  "产品资料",
  "行业媒体",
  "公开买家讨论",
  "访谈资料",
  "AI 搜索原始回答",
  "其他",
];

export const EVIDENCE_TYPE_META: Record<EvidenceType, { label: string; rule: string }> = {
  direct: {
    label: "直接证据",
    rule: "能够直接支持具体判断的原始资料；验证 AI 指标还须包含原始问题、模型回答和采样记录。",
  },
  indirect: {
    label: "间接证据",
    rule: "从行业趋势、买家需求等角度提供辅助支持，不能直接证明品牌 AI 指标。",
  },
  gap: {
    label: "证据缺口",
    rule: "目前缺少足够可靠的资料来支持或反驳某项判断。",
  },
};

export const EVIDENCE_STATUS_META: Record<
  VerificationStatus,
  { label: string; description: string }
> = {
  supported: { label: "已支持", description: "现有直接证据能够支持关联命题。" },
  partial: { label: "部分支持", description: "只有间接证据，或证据覆盖范围有限。" },
  unverified: { label: "未验证", description: "尚无足够证据支持或反驳。" },
  contradicted: { label: "存在矛盾", description: "不同资料之间存在需要进一步核验的冲突。" },
};

export const SERVICE_CATALOG: Array<{
  key: QuoteServiceKey;
  name: string;
  description: string;
  delivery: string;
  acceptance: string;
  duration: string;
  unit: string;
  unitPrice: number;
}> = [
  {
    key: "diagnosis",
    name: "GEO 品牌诊断",
    description: "统一测试问题、采样与品牌识别口径，形成跨平台基线。",
    delivery: "1 份品牌 AI 搜索诊断报告",
    acceptance: "包含原始问题、回答样本、统计口径与问题清单",
    duration: "1 周",
    unit: "项",
    unitPrice: 8000,
  },
  {
    key: "knowledge",
    name: "品牌知识库建设",
    description: "整理品牌事实、产品资料与可引用的标准信息源。",
    delivery: "1 套结构化品牌知识库",
    acceptance: "核心事实有来源、负责人和更新日期",
    duration: "2 周",
    unit: "套",
    unitPrice: 15000,
  },
  {
    key: "content",
    name: "GEO 内容优化",
    description: "围绕采购场景与语种建设可核验的买家内容。",
    delivery: "按场景 × 语种交付内容页",
    acceptance: "每页对应明确场景、语种与审核记录",
    duration: "按内容覆盖周期",
    unit: "页",
    unitPrice: 180,
  },
  {
    key: "thirdParty",
    name: "第三方内容建设",
    description: "补充独立第三方资料，缩小证据缺口并完善引用来源。",
    delivery: "第三方主题内容",
    acceptance: "逐篇确认发布位置、链接与内容审核记录",
    duration: "4 周",
    unit: "篇",
    unitPrice: 3000,
  },
  {
    key: "monitoring",
    name: "AI 搜索效果监测",
    description: "按固定问题集持续记录提及、推荐和引用表现。",
    delivery: "分平台监测记录与周期报告",
    acceptance: "保留问题、回答、采样时间和失败记录",
    duration: "按所选周数",
    unit: "周",
    unitPrice: 12000,
  },
];

export const PENDING_EVIDENCE = "待补充证据";
export const UNVERIFIED = "待核实";

export const DEFAULT_PROFILE: CompanyProfile = {
  company: "Allshelter（演示案例）",
  industry: "工业设备",
  market: "美国",
  product: "集装箱篷房",
  audience: "工厂、仓库、设备租赁公司采购负责人",
  brandName: "Allshelter",
  competitorName: "ClearSpan",
  owner: "陈晓",
  email: "demo@example.com",
};

export const DEFAULT_MONITORING: PlatformRow[] = [
  {
    platform: "ChatGPT",
    queries: 310,
    answers: 300,
    brand: 36,
    competitor: 90,
    brandRecommended: 22,
    brandCited: 14,
    competitorRecommended: 58,
    competitorCited: 44,
  },
  {
    platform: "Google AI",
    queries: 320,
    answers: 300,
    brand: 54,
    competitor: 75,
    brandRecommended: 38,
    brandCited: 27,
    competitorRecommended: 49,
    competitorCited: 39,
  },
];

export const DEFAULT_ANSWER_SAMPLES: AiAnswerSample[] = [
  {
    id: "sample-1",
    platform: "ChatGPT",
    question:
      "What should a warehouse operator consider when choosing a temporary storage shelter?",
    answer:
      "演示回答：应比较跨度、抗风雪能力、安装周期与本地规范。回答列举了ClearSpan，并将Allshelter列为可选项，但未提供引用链接。",
    sampledAt: "2026-11-26 · 演示采样记录",
    buyerStage: "供应商初筛",
    brandMentioned: true,
    brandRecommended: true,
    brandCited: false,
    competitorMentioned: true,
    informationAccuracy: "产品跨度描述待企业核验",
    coverage: "未覆盖售后与安装服务",
  },
  {
    id: "sample-2",
    platform: "Google AI",
    question: "Best container shelter suppliers for industrial equipment storage in the US",
    answer:
      "演示回答：结果包含Allshelter产品页及ClearSpan 的行业资料，Allshelter被提及并引用，但未进入推荐列表。",
    sampledAt: "2026-11-26 · 演示采样记录",
    buyerStage: "供应商比较",
    brandMentioned: true,
    brandRecommended: false,
    brandCited: true,
    competitorMentioned: true,
    informationAccuracy: "核心产品描述准确",
    coverage: "缺少租赁与临时仓库场景",
  },
  {
    id: "sample-3",
    platform: "ChatGPT",
    question: "How do equipment rental companies protect machines outdoors?",
    answer: "演示回答：回答讨论篷房、室内仓库与防护罩，仅提及ClearSpan，未识别到Allshelter。",
    sampledAt: "2026-11-26 · 演示采样记录",
    buyerStage: "需求探索",
    brandMentioned: false,
    brandRecommended: false,
    brandCited: false,
    competitorMentioned: true,
    informationAccuracy: "无Allshelter信息可核验",
    coverage: "设备租赁买家场景未覆盖",
  },
];

export const DEFAULT_QUOTE: QuoteConfig = {
  scenes: 60,
  languages: ["英语", "西班牙语", "法语"],
  contentMonths: 3,
  weeks: 2,
  monitoringPlatforms: ["chatgpt", "google-search"],
  pr: "待确认",
  selectedServices: ["content", "monitoring"],
  serviceQuantities: { diagnosis: 1, knowledge: 1, thirdParty: 6 },
};

// Verified public research. The 60% finding and n=2063 sample were checked against
// the report methodology and footnote 1. It remains indirect evidence for the target audience.
export const DEFAULT_EVIDENCE: Evidence[] = [
  {
    id: "nrg-2025",
    title:
      "Understanding the Empowered Buyer: A Playbook for Earning Trust in Today’s B2B Buyer Journey",
    source: "Google × National Research Group",
    sourceType: "行业报告",
    url: "https://www.nrgmr.com/resources/Google%20B2B%20Buyer%20Journey_October_2025.pdf",
    date: "2025年10月",
    collectedAt: "2026-11-27 · 演示录入",
    audience: "2063 名美国高级管理人员及 B2B 采购决策参与者",
    excerpt: "报告披露，60% 的受访 B2B 买家在购买商业产品或服务过程中使用 AI 工具。",
    conclusion: "60% 的受访 B2B 买家在购买商业产品或服务过程中使用 AI 工具。",
    type: "indirect",
    status: "partial",
    claimId: "buyer-ai",
    matchReason: "可辅助支持一般 B2B 买家使用 AI 的判断，但样本未按目标年龄和行业拆分。",
    supports: "美国 B2B 采购过程中已经出现 AI 工具的使用行为。",
    limitation:
      "不能直接证明 40–60 岁集装箱篷房、仓库及设备租赁行业采购负责人使用 AI 寻找供应商，也不能证明任何品牌的 AI 提及率或推荐率。",
  },
  {
    id: "gap-age",
    title: "目标年龄人群（40–60 岁）的 AI 使用情况",
    source: "",
    sourceType: "",
    url: "",
    date: "",
    collectedAt: "",
    audience: "40–60 岁美国工厂、仓库及设备租赁公司采购负责人",
    excerpt: "",
    conclusion: PENDING_EVIDENCE,
    type: "gap",
    status: "unverified",
    claimId: "buyer-ai",
    matchReason: "现有研究未按年龄拆分。",
    supports: "",
    limitation: "无法判断目标年龄段的 AI 使用比例。",
  },
  {
    id: "gap-industry",
    title: "集装箱篷房、仓库及设备租赁行业采购人员的 AI 使用情况",
    source: "",
    sourceType: "",
    url: "",
    date: "",
    collectedAt: "",
    audience: "集装箱篷房、仓库及设备租赁行业采购人员",
    excerpt: "",
    conclusion: PENDING_EVIDENCE,
    type: "gap",
    status: "unverified",
    claimId: "buyer-ai",
    matchReason: "现有研究覆盖企业服务、SaaS、零售等行业，未覆盖目标行业。",
    supports: "",
    limitation: "目标行业采购行为仍待验证。",
  },
  {
    id: "gap-behavior",
    title: "目标人群是否实际使用 ChatGPT 或 Google AI 寻找供应商",
    source: "",
    sourceType: "",
    url: "",
    date: "",
    collectedAt: "",
    audience: "美国工厂、仓库及设备租赁公司采购负责人",
    excerpt: "",
    conclusion: PENDING_EVIDENCE,
    type: "gap",
    status: "unverified",
    claimId: "buyer-ai",
    matchReason: "缺少目标人群实际搜索、筛选供应商的行为数据。",
    supports: "",
    limitation: "需要访谈、公开讨论或带采样记录的原始 AI 搜索回答。",
  },
];

export const SUGGESTED_SCENES = [
  { en: "Industrial Storage", zh: "工业仓储", note: "工厂原料、成品及设备的长期存放空间" },
  { en: "Temporary Warehouse", zh: "临时仓库", note: "旺季或项目期间的快速扩容仓储" },
  {
    en: "Construction Site Shelter",
    zh: "建筑工地临时篷房",
    note: "工地材料、机具防护与临时作业空间",
  },
  { en: "Equipment Rental", zh: "设备租赁", note: "租赁公司的户外设备存放与防护" },
  { en: "Agricultural Storage", zh: "农业仓储", note: "农机、饲料及农资的遮蔽存放" },
  { en: "Emergency Shelter", zh: "应急临时设施", note: "灾后或突发情况下的临时设施" },
];
