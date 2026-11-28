import { buildResearchClaims, diagnose, type ResearchClaim } from "./geo-calc";
import { displayValue } from "./i18n";
import type { AiAnswerSample, Evidence, PlatformRow } from "./geo-data";

export type ResearchQuestion = ResearchClaim & {
  titleEn?: string;
  objective: string;
  objectiveEn?: string;
  origin: "diagnosis" | "manual" | "existing";
  syncedAt?: string;
  diagnosis?: { signature: string; samples: AiAnswerSample[]; metrics: PlatformRow[] };
};
export type ResearchSource = {
  id: string;
  questionId: string;
  title: string;
  url: string;
  date: string;
  source: string;
  sourceType: string;
  access: "unverified" | "verified" | "unavailable";
};
export const CLAIM_TITLES_EN = [
  "Is brand AI visibility lower than the competitor?",
  "Is there a brand recommendation gap?",
  "Does the brand lack citable information sources?",
  "Do target industrial buyers use AI to find or shortlist suppliers?",
];
export function defaultResearchQuestions(metrics: PlatformRow[]): ResearchQuestion[] {
  return buildResearchClaims(diagnose(metrics)).map((claim, i) => ({
    ...claim,
    titleEn: CLAIM_TITLES_EN[i] ?? claim.title,
    objective: claim.evidenceRequirement,
    objectiveEn: claim.kind === "ai-metric"
      ? "Verify original questions, answers, sampling records and counting rules; industry reports cannot prove AI metrics."
      : "Verify age, industry and actual purchasing behavior without extrapolating general B2B trends.",
    origin: "existing",
  }));
}
// Identity covers the entire report, not a UI filter or the time of clicking sync.
export function diagnosisSignature(metrics: PlatformRow[], samples: AiAnswerSample[]) {
  return JSON.stringify({ metrics, samples });
}
export function syncResearchQuestions(
  questions: ResearchQuestion[], metrics: PlatformRow[], samples: AiAnswerSample[], syncedAt: string,
): ResearchQuestion[] {
  const signature = diagnosisSignature(metrics, samples);
  const next = [...questions];
  for (const candidate of defaultResearchQuestions(metrics)) {
    const index = next.findIndex((q) => q.id === candidate.id);
    const previous = index < 0 ? undefined : next[index];
    if (previous?.diagnosis?.signature === signature) continue;
    const value: ResearchQuestion = {
      ...candidate,
      ...(previous && previous.origin !== "existing" ? {
        title: previous.title, objective: previous.objective,
        ...(previous.titleEn ? { titleEn: previous.titleEn } : {}),
        ...(previous.objectiveEn ? { objectiveEn: previous.objectiveEn } : {}),
      } : {}),
      origin: "diagnosis", syncedAt,
      diagnosis: { signature, samples: structuredClone(samples), metrics: structuredClone(metrics) },
    };
    if (index < 0) next.push(value); else next[index] = value;
  }
  return next;
}
export function safeSourceUrl(url: string): boolean {
  try { return ["https:", "http:"].includes(new URL(url).protocol); } catch { return false; }
}
export function questionSynthesis(question: ResearchQuestion, evidence: Evidence[]) {
  const linked = evidence.filter((e) => e.claimId === question.id);
  const usable = linked.filter((e) => e.type !== "gap" && safeSourceUrl(e.url));
  const direct = usable.filter((e) => e.type === "direct");
  const indirect = usable.filter((e) => e.type === "indirect");
  const gaps = linked.filter((e) => e.type === "gap");
  const supported = direct.filter((e) => e.status === "supported" &&
    (question.kind !== "ai-metric" || e.sourceType === "AI 搜索原始回答"));
  const partial = indirect.filter((e) => e.status === "partial");
  const conflicts = usable.filter((e) => e.status === "contradicted");
  const findings = [...supported, ...partial];
  return { direct, indirect, gaps, conflicts, findings,
    status: conflicts.length ? "contradicted" : supported.length ? "supported" : partial.length ? "partial" : "unverified",
    pending: [...gaps.map((e) => e.limitation || e.title), ...usable.filter((e) => e.status !== "supported").map((e) => e.limitation).filter(Boolean)],
  };
}
export function researchReportText(questions: ResearchQuestion[], evidence: Evidence[], locale: "zh" | "en") {
  const en = locale === "en";
  const value = (text: string) => displayValue(text, locale);
  const text = [en ? "Evidence-based Buyer Research Report" : "证据驱动型买家调研报告",
    en ? "Local evidence analysis; no live search or model calls. Diagnosis samples are demo data. Refresh restores defaults." : "本地证据分析，未执行真实搜索或模型调用；诊断样本为演示数据，刷新恢复默认。"];
  for (const q of questions) {
    const s = questionSynthesis(q, evidence);
    text.push("", `${en ? "Research question" : "研究问题"}: ${en ? q.titleEn ?? q.title : q.title}`,
      `${en ? "Research objective" : "研究目标"}: ${en ? q.objectiveEn ?? q.objective : q.objective}`,
      `${en ? "Origin" : "来源"}: ${en ? ({ diagnosis: "Synced diagnosis", manual: "Manually added", existing: "Existing research question" }[q.origin]) : ({ diagnosis: "数据诊断同步", manual: "手动添加", existing: "既有研究问题" }[q.origin])}${q.syncedAt ? ` · ${q.syncedAt}` : ""}`);
    const groups: Array<[string, Evidence[]]> = [
      [en ? "Core findings (evidence-scoped, not causal)" : "核心发现（仅限证据范围，不代表因果）", s.findings],
      [en ? "Direct evidence" : "直接证据", s.direct],
      [en ? "Indirect evidence" : "间接证据", s.indirect],
      [en ? "Evidence gaps" : "证据缺口", s.gaps],
      [en ? "Conflicting evidence" : "存在矛盾", s.conflicts],
    ];
    for (const [label, rows] of groups) {
      text.push(label);
      text.push(...(rows.length ? rows.map((e) => `[${e.id}] ${value(e.title)}\n${value(e.excerpt || e.conclusion)}\n${e.source} · ${value(e.date)}\n${e.url}\n${en ? "Match / limitation" : "匹配理由 / 局限"}: ${value(e.matchReason)} / ${value(e.limitation)}\n${en ? "Reliability / relevance / recency" : "可信度 / 相关性 / 时效性"}: ${value(e.reliability ?? "") || (en ? "Not assessed" : "未评估")} / ${value(e.relevance ?? "") || (en ? "Not assessed" : "未评估")} / ${value(e.recency ?? "") || (en ? "Not assessed" : "未评估")}`)
        : [en ? "Insufficient supporting evidence." : "尚无充分证据支持"]));
    }
    text.push(`${en ? "Conclusion" : "研究结论"}: ${s.status === "supported"
      ? (en ? "Supported within the cited evidence scope; see findings above." : "仅在以上所引用证据范围内得到支持，详见核心发现。")
      : s.status === "contradicted" ? (en ? "Conflicting evidence requires further verification." : "资料存在矛盾，结论仍待验证。")
      : (en ? "Insufficient supporting evidence; auxiliary findings do not prove the full question." : "尚无充分证据支持；辅助发现不能证明完整研究问题。")}`,
      `${en ? "Pending verification" : "待验证事项"}: ${s.pending.map(value).join(en ? "; " : "；") || (en ? "Validate audience, actual behavior and coverage with buyer interviews or customer feedback." : "通过买家访谈或客户反馈核验人群、实际行为及覆盖范围。")}`);
    if (q.diagnosis) text.push(en ? "Linked diagnosis metrics (demo)" : "关联诊断指标（演示）",
      ...q.diagnosis.metrics.map((m) => `${m.platform === "Google AI" ? "Google AI Overviews / AI Mode" : m.platform}: ${en ? "Valid answers / brand mentions / recommendations / citations" : "有效回答 / 品牌提及 / 推荐 / 引用"}: ${m.answers} / ${m.brand} / ${m.brandRecommended} / ${m.brandCited}`),
      en ? "Linked original diagnosis answers (demo)" : "关联诊断原始回答（演示）",
      ...q.diagnosis.samples.map((a) => `${a.id} · ${a.platform} · ${a.sampledAt}\n${en ? a.questionEn ?? a.question : a.question}\n${en ? a.answerEn ?? a.answer : a.answer}\n${en ? "Mention / recommendation / citation" : "提及 / 推荐 / 引用"}: ${a.brandMentioned} / ${a.brandRecommended} / ${a.brandCited}`));
  }
  return text.join("\n");
}