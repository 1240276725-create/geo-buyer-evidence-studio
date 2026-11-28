// Builds the client proposal from the same shared data every module uses.
// The proposal page, "copy" and "export" all render from this one section model.
import { calcQuote, claimVerification, diagnose, formatRate, groupEvidence, type ResearchClaim } from "./geo-calc";
import {
  EVIDENCE_STATUS_META,
  EVIDENCE_TYPE_META,
  PENDING_EVIDENCE,
  SUGGESTED_SCENES,
  type CompanyProfile,
  type Evidence,
  type PlatformRow,
  type QuoteConfig,
} from "./geo-data";

import { defaultResearchQuestions, questionSynthesis, type ResearchQuestion } from "./buyer-research";
import { displayValue, type Locale } from "./i18n";
import { money, quoteLineDetail, serviceLanguages, servicePresentation } from "./service-labels";
import { RESEARCH_STATUS_EN, RESEARCH_TYPE_EN } from "./research-labels";

const uniq = (list: string[]) => [...new Set(list.map((s) => s.trim()).filter(Boolean))];

/** Validation for a new or edited evidence record; returns an error message or null. */
export function evidenceRuleError(e: Omit<Evidence, "id">, claims: ResearchClaim[]): string | null {
  if (!e.title.trim()) return "请填写证据名称";
  if (e.type === "gap") return null;
  if (!e.url.trim()) return "直接证据和间接证据必须填写原始链接";
  if (!e.conclusion.trim()) return "请填写结论";
  const claim = claims.find((c) => c.id === e.claimId);
  if (claim?.kind === "ai-metric" && e.type === "direct" && e.sourceType !== "AI 搜索原始回答")
    return "AI 指标命题的直接证据必须是带采样记录的「AI 搜索原始回答」；行业报告等资料只能作为间接证据。";
  if (e.type === "indirect" && e.status === "supported") return "间接证据只能标记为「部分支持」「未验证」或「存在矛盾」。";
  return null;
}

export function summarizeVerification(claims: ResearchClaim[], evidence: Evidence[]) {
  const g = groupEvidence(evidence);
  const direct = uniq(g.direct.filter((e) => e.status === "supported").map((e) => e.supports || e.conclusion));
  const indirect = uniq(g.indirect.filter((e) => e.status !== "contradicted").map((e) => e.supports || e.conclusion));
  const open = uniq([
    ...claims.filter((c) => claimVerification(c.id, evidence) !== "supported").map((c) => `${c.title}（${EVIDENCE_STATUS_META[claimVerification(c.id, evidence)].label}）`),
    ...g.gap.map((e) => `证据缺口：${e.title}`),
  ]);
  const next = uniq([
    ...claims
      .filter((c) => c.kind === "ai-metric" && claimVerification(c.id, evidence) !== "supported")
      .map(() => "按固定问题集重新采样 ChatGPT / Google AI，保存原始问题、回答与采样时间，以核验 AI 指标命题。"),
    ...g.gap.map((e) => `补充「${e.title}」：${e.limitation || "需访谈、公开买家讨论或原始 AI 回答"}`),
  ]);
  return { direct, indirect, open, next };
}

export function summarizeResearch(evidence: Evidence[]) {
  const g = groupEvidence(evidence);
  const items = [...g.direct, ...g.indirect];
  let verdict =
    g.direct.length > 0
      ? `已有 ${g.direct.length} 条直接证据可支持相关命题。`
      : g.indirect.length > 0
        ? `目前仅有 ${g.indirect.length} 条间接证据，只能说明一般 B2B 买家使用 AI，尚不能直接证明目标人群使用 AI 寻找供应商，也不能证明品牌 AI 指标。`
        : `暂无可用证据，${PENDING_EVIDENCE}。`;
  if (g.gap.length > 0) verdict += `仍有 ${g.gap.length} 个证据缺口待补充。`;
  return { verdict, items, gaps: g.gap, limitations: uniq(items.map((e) => e.limitation)), supports: uniq(items.map((e) => e.supports)) };
}

export type Block =
  | { kind: "p"; text: string; note?: boolean }
  | { kind: "list"; items: string[] }
  | { kind: "table"; head: string[]; rows: string[][]; foot?: string[] };
export type ProposalSection = { id: string; title: string; blocks: Block[] };

export type ProposalNotes = Partial<Record<Locale, Record<string, string>>>;
export function buildProposal(input: {
  project: string;
  profile: CompanyProfile;
  monitoring: PlatformRow[];
  evidence: Evidence[];
  config: QuoteConfig;
  researchQuestions?: ResearchQuestion[];
  researchCompleted?: string[];
  proposalNotes?: ProposalNotes;
}, locale: Locale = "zh") {
  const t = (zh: string, en: string) => locale === "en" ? en : zh;
  const value = (text: string) => displayValue(text, locale);
  const pf = input.profile;
  const config = input.config;
  const diag = diagnose(input.monitoring);
  const o = diag.overall;
  const quote = calcQuote(config);
  const questions = input.researchQuestions ?? defaultResearchQuestions(input.monitoring);
  const summaries = questions.map((question) => ({ question, result: questionSynthesis(question, input.evidence) }));
  const linked = input.evidence.filter((e) => questions.some((q) => q.id === e.claimId));
  const findings = summaries.flatMap((s) => s.result.findings);
  const gaps = linked.filter((e) => e.type === "gap");
  const rate = (n: number | null) => n === null ? t("暂无有效数据", "No valid data") : formatRate(n);
  const comp = value(pf.competitorName);
  const brand = value(pf.brandName);
  const questionTitle = (q: ResearchQuestion) => locale === "en" ? q.titleEn ?? q.title : q.title;
  const statusLabel = (status: string) => locale === "en" ? RESEARCH_STATUS_EN[status as keyof typeof RESEARCH_STATUS_EN] ?? status : EVIDENCE_STATUS_META[status as keyof typeof EVIDENCE_STATUS_META]?.label ?? status;
  const typeLabel = (e: Evidence) => locale === "en" ? RESEARCH_TYPE_EN[e.type].label : EVIDENCE_TYPE_META[e.type].label;
  const has = (key: string) => quote.lines.some((l) => l.key === key);
  const research = {
    items: linked.filter((e) => e.type !== "gap"), gaps,
    limitations: uniq(linked.map((e) => value(e.limitation))),
    supports: uniq(findings.map((e) => value(e.supports || e.conclusion))),
    verdict: findings.length
      ? t("以下发现仅限关联证据覆盖范围；间接证据不证明目标买家的完整采购行为。", "Findings are limited to linked evidence scope; indirect evidence does not prove complete target buyer purchasing behavior.")
      : t("尚无充分证据支持，待补充证据。", "Insufficient supporting evidence; evidence needed."),
  };
  const sections: ProposalSection[] = [
    { id: "background", title: t("客户品牌现状与核心问题", "Brand Context & Core Challenges"), blocks: [
      { kind: "p", text: t(`${pf.company}属于${pf.industry}行业，面向${pf.market}市场提供${pf.product}；目标买家为${pf.audience}。`, `${value(pf.company)} operates in ${value(pf.industry)}, offering ${value(pf.product)} in ${value(pf.market)} to ${value(pf.audience)}.`) },
      { kind: "table", head: [t("平台", "Platform"), t("有效回答", "Valid answers"), t(`${brand} 提及/推荐/引用`, `${brand} mentions / recommendations / citations`), t(`${comp} 提及/推荐/引用`, `${comp} mentions / recommendations / citations`)], rows: [...diag.platforms, o].map((r) => [value(r.platform), String(r.answers), `${rate(r.brandRate)} / ${rate(r.brandRecommendRate)} / ${rate(r.brandCitationRate)}`, `${rate(r.competitorRate)} / ${rate(r.competitorRecommendRate)} / ${rate(r.competitorCitationRate)}`]) },
      { kind: "p", text: t(`整体品牌提及率 ${rate(o.brandRate)}，竞品 ${rate(o.competitorRate)}；品牌推荐率 ${rate(o.brandRecommendRate)}，引用率 ${rate(o.brandCitationRate)}。`, `Overall brand mention rate: ${rate(o.brandRate)}; competitor: ${rate(o.competitorRate)}. Brand recommendation rate: ${rate(o.brandRecommendRate)}; citation rate: ${rate(o.brandCitationRate)}.`) },
      { kind: "list", items: questions.length ? questions.map(questionTitle) : [t("尚未登记品牌研究问题。", "No brand research questions recorded.")] },
      { kind: "p", note: true, text: t("诊断指标为当前演示样本的计算结果，不代表市场份额、真实采购行为或服务因果效果。", "Diagnosis metrics are calculated from current demo samples, not market share, actual purchasing behavior or causal service impact.") },
    ] },
    { id: "research", title: t("目标买家需求与研究发现", "Buyer Needs & Research Findings"), blocks: [
      { kind: "p", text: research.verdict },
      { kind: "table", head: [t("研究问题", "Research question"), t("研究目标", "Objective"), t("证据结论状态", "Evidence conclusion status")], rows: summaries.map(({ question, result }) => [questionTitle(question), locale === "en" ? question.objectiveEn ?? question.objective : question.objective, statusLabel(result.status)]) },
      { kind: "list", items: findings.length ? findings.map((e) => `[${e.id}] ${value(e.supports || e.conclusion)}【${typeLabel(e)}】`) : [t("待补充证据", "Evidence needed")] },
      { kind: "p", note: true, text: t("未验证和矛盾资料不作为已支持发现；公开行业趋势不能直接外推目标年龄、行业或实际采购行为。", "Unverified and conflicting material is not a supported finding; general trends cannot be extrapolated to target age, industry or actual purchasing behavior.") },
    ] },
    { id: "evidence", title: t("关键证据及证据缺口", "Key Evidence & Gaps"), blocks: [
      ...(["direct", "indirect", "gap"] as const).flatMap((type): Block[] => {
        const rows = linked.filter((e) => e.type === type);
        return [{ kind: "p", text: locale === "en" ? RESEARCH_TYPE_EN[type].label : EVIDENCE_TYPE_META[type].label }, { kind: "list", items: rows.length ? rows.map((e) => t(
          `[${e.id}] ${e.title}【${typeLabel(e)} · ${statusLabel(e.status)}】来源：${e.source || "待补充证据"}${e.date ? ` · ${e.date}` : ""}${e.url ? `（${e.url}）` : ""}。结论：${e.conclusion || "待补充证据"}。调查对象：${e.audience || "待核实"}。匹配理由：${e.matchReason || "待核实"}。局限：${e.limitation || "待核实"}`,
          `[${e.id}] ${value(e.title)} [${typeLabel(e)} · ${statusLabel(e.status)}]. Source: ${e.source || "Evidence needed"}${e.date ? ` · ${value(e.date)}` : ""}${e.url ? ` (${e.url})` : ""}. Conclusion: ${value(e.conclusion) || "Evidence needed"}. Audience: ${value(e.audience) || "Unverified"}. Match: ${value(e.matchReason) || "Unverified"}. Limitation: ${value(e.limitation) || "Unverified"}`,
        )) : [t(type === "gap" ? "暂无已登记缺口；不代表所有问题已验证。" : "待补充证据", type === "gap" ? "No gaps recorded; this does not mean all questions are verified." : "Evidence needed")] }];
      }),
    ] },
    { id: "strategy", title: t("GEO 优化目标与策略", "GEO Objectives & Strategy"), blocks: [
      { kind: "list", items: [
        t(`围绕${value(pf.product)}在${value(pf.market)}的采购问题完善品牌信息，复核提及、推荐与引用表现。`, `Improve brand information around purchasing questions for ${value(pf.product)} in ${value(pf.market)} and remeasure mentions, recommendations and citations.`),
        t(`补充已登记的 ${gaps.length} 个证据缺口；未经验证的买家需求保留为假设。`, `Address ${gaps.length} recorded evidence gaps; unverified buyer needs remain hypotheses.`),
        ...quote.lines.map((l) => { const s = servicePresentation(l.key, locale); return `${s.name}: ${s.description}`; }),
      ] },
      ...(has("content") ? [{ kind: "p" as const, text: t(`以下为 ${quote.scenes} 个采购场景的建议方向，尚未经客户调研验证；具体题目需与客户确认。`, `Suggested directions for ${quote.scenes} purchasing scenarios; these are not validated buyer findings and require client confirmation.`) }, { kind: "list" as const, items: SUGGESTED_SCENES.slice(0, Math.min(quote.scenes, SUGGESTED_SCENES.length)).map((s) => locale === "en" ? s.en : `${s.zh}（${s.en}）`) }] : []),
      { kind: "p", note: true, text: t("目标为方向性目标，不承诺具体排名、流量、销售或提升幅度。", "Objectives are directional, with no guarantee of rankings, traffic, sales or a specific uplift.") },
    ] },
    { id: "deliverables", title: t("服务内容与交付成果", "Service Scope & Deliverables"), blocks: [
      { kind: "p", text: t(`目标市场：${pf.market}；内容覆盖 ${quote.scenes} 个核心场景，服务语言为${serviceLanguages(config, locale)}，对应 ${quote.pages} 页场景内容。`, `Target market: ${value(pf.market)}. Content scope: ${quote.scenes} core scenarios in ${serviceLanguages(config, locale)}, corresponding to ${quote.pages} content pages.`) },
      { kind: "table", head: [t("服务", "Service"), t("数量", "Quantity"), t("交付成果", "Deliverables"), t("验收标准", "Acceptance")], rows: quote.lines.map((l) => { const s = servicePresentation(l.key, locale); return [s.name, `${l.quantity} ${s.unit}`, s.delivery, s.acceptance]; }) },
      ...(!quote.lines.length ? [{ kind: "p" as const, text: t("尚未选择服务项目，请先确认服务范围。", "No services selected; confirm the scope of work first.") }] : []),
    ] },
    { id: "plan", title: t("项目执行周期与阶段安排", "Timeline & Delivery Plan"), blocks: [
      { kind: "table", head: [t("阶段", "Stage"), t("工作内容", "Work"), t("周期", "Period")], rows: quote.lines.map((l, i) => { const s = servicePresentation(l.key, locale); return [t(`阶段 ${i + 1}`, `Stage ${i + 1}`), `${s.name} · ${l.quantity} ${s.unit}`, l.key === "content" ? t(`${config.contentMonths} 个月`, `${config.contentMonths} months`) : l.key === "monitoring" ? t(`${quote.weeks} 周`, `${quote.weeks} weeks`) : s.duration]; }) },
      { kind: "list", items: [t(`内容覆盖周期：${config.contentMonths} 个月（不参与计费）`, `Content period: ${config.contentMonths} months (not a billing multiplier)`), t(`效果监测周期：${quote.weeks} 周`, `Monitoring period: ${quote.weeks} weeks`), t("阶段可并行执行，最终排期及职责以双方确认的计划为准。", "Stages may run in parallel; final timing and responsibilities require agreement.")] },
    ] },
    { id: "budget", title: t("服务报价与费用明细", "Service Pricing & Budget"), blocks: [
      { kind: "table", head: [t("服务项目", "Service"), t("数量", "Quantity"), t("单价", "Unit price"), t("金额", "Amount")], rows: [
        ...quote.lines.map((l) => { const s = servicePresentation(l.key, locale); return [s.name, `${l.quantity} ${s.unit}（${quoteLineDetail(l, config, locale)}）`, `${money(l.unitPrice, locale)} / ${s.unit}`, money(l.amount, locale)]; }),
        [t("PR 服务", "PR service"), value(config.pr), t("待确认", "To be confirmed"), config.pr === "不包含" ? "—" : t("待确认", "To be confirmed")],
      ], foot: [t("已确认小计", "Confirmed subtotal"), "", "", money(quote.subtotal, locale)] },
      { kind: "p", note: true, text: t("演示价格，人民币不含税。PR 待确认金额不计入已确认小计，内容覆盖周期不参与计费；费用与交付内容须经双方确认。", "Demo prices in CNY, excluding tax. Unconfirmed PR costs are excluded; the content period is not a billing multiplier. Fees and deliverables require agreement.") },
    ] },
    { id: "metrics", title: t("预期成果及效果评估方式", "Expected Outcomes & Evaluation"), blocks: [
      { kind: "list", items: [
        t("预期交付可审核的品牌信息、场景内容和监测记录，以已选服务范围为准。", "Expected deliverables are reviewable brand information, scenario content and monitoring records, subject to selected scope."),
        t(`AI 品牌提及率、推荐率、引用率（演示基线 ${rate(o.brandRate)} / ${rate(o.brandRecommendRate)} / ${rate(o.brandCitationRate)}）`, `AI brand mention, recommendation and citation rates (demo baseline ${rate(o.brandRate)} / ${rate(o.brandRecommendRate)} / ${rate(o.brandCitationRate)})`),
        t(`与${comp}的提及、推荐、引用差距；品牌信息准确度与问题覆盖情况。`, `Mention, recommendation and citation gaps against ${comp}; brand information accuracy and question coverage.`),
        t("证据缺口补充情况与研究问题核验状态变化。", "Evidence gap coverage and changes in research question verification status."),
      ] },
      { kind: "p", note: true, text: t("评估使用同一问题集、同一平台与统一统计口径；指标变化不直接等同于服务因果效果，未执行真实市场验证。", "Evaluate with the same question set, platforms and counting rules. Metric changes do not establish causal service impact; no real market validation has been performed.") },
    ] },
  ];
  for (const section of sections) {
    const note = input.proposalNotes?.[locale]?.[section.id]?.trim();
    if (note) section.blocks.push({ kind: "p", text: `${t("客户补充说明", "Client notes")}: ${note}` });
  }
  return { project: value(input.project), profile: pf, diag, quote, research, sections, locale };
}

export type Proposal = ReturnType<typeof buildProposal>;
const num = (i: number) => String(i + 1).padStart(2, "0");
export function proposalToText(p: Proposal): string {
  const L = [`${p.project} · ${p.locale === "en" ? "GEO Client Proposal (demo draft)" : "GEO 客户执行方案（演示草稿）"}`, ""];
  p.sections.forEach((s, i) => {
    L.push(`${num(i)} ${s.title}`);
    s.blocks.forEach((b) => {
      if (b.kind === "p") L.push(b.note ? `${p.locale === "en" ? "Note" : "注"}: ${b.text}` : b.text);
      else if (b.kind === "list") b.items.forEach((text) => L.push(`- ${text}`));
      else { L.push(b.head.join(" | ")); b.rows.forEach((r) => L.push(r.join(" | "))); if (b.foot) L.push(b.foot.filter(Boolean).join(p.locale === "en" ? ": " : "：")); }
    });
    L.push("");
  });
  return L.join("\n");
}
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export function proposalToHtml(p: Proposal): string {
  const body = p.sections.map((s, i) => {
    const blocks = s.blocks.map((b) => {
      if (b.kind === "p") return `<p${b.note ? ' class="muted"' : ""}>${esc(b.text)}</p>`;
      if (b.kind === "list") return `<ul>${b.items.map((text) => `<li>${esc(text)}</li>`).join("")}</ul>`;
      const foot = b.foot ? `<tfoot><tr><th colspan="${b.head.length - 1}">${esc(b.foot[0] ?? "")}</th><th>${esc(b.foot.at(-1) ?? "")}</th></tr></tfoot>` : "";
      return `<div class="table-wrap"><table><thead><tr>${b.head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody>${foot}</table></div>`;
    }).join("");
    return `<section><h2>${num(i)} ${esc(s.title)}</h2>${blocks}</section>`;
  }).join("");
  const title = p.locale === "en" ? "GEO Client Proposal" : "GEO 客户执行方案";
  const demo = p.locale === "en" ? "Demo draft · metrics and prices are demo data" : "演示草稿 · 指标与价格为演示数据";
  return `<!doctype html><html lang="${p.locale === "en" ? "en" : "zh-CN"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(p.project)} · ${title}</title>
<style>:root{--ink:#2b2f36;--accent:#2f6fe4;--line:#e2e5ea;--soft:#f4f5f7;--muted:#7a808a}body{font-family:"IBM Plex Sans","Noto Sans SC","PingFang SC",sans-serif;color:var(--ink);max-width:860px;margin:40px auto;padding:0 24px;font-size:14px;line-height:1.8;overflow-wrap:anywhere}h1{font-size:24px;border-bottom:2px solid var(--accent);padding-bottom:16px}h2{font-size:17px;margin-top:32px;color:var(--accent)}.table-wrap{overflow-x:auto}table{border-collapse:collapse;width:100%;margin:8px 0}th,td{border:1px solid var(--line);padding:8px 12px;text-align:left}th{background:var(--soft);font-weight:500}.muted{color:var(--muted);font-size:12px}@media print{body{margin:0;padding:0}.table-wrap{overflow:visible}h2{break-after:avoid}}</style></head><body><h1>${esc(p.project)}<br>${title}</h1><p class="muted">${esc(displayValue(p.profile.company, p.locale))} · ${demo}</p>${body}</body></html>`;
}
