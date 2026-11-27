// Builds the client proposal from the same shared data every module uses.
// The proposal page, "copy" and "export" all render from this one section model.
import { buildResearchClaims, calcQuote, claimVerification, diagnose, formatRate, formatYuan, groupEvidence, type ResearchClaim } from "./geo-calc";
import {
  EVIDENCE_STATUS_META,
  EVIDENCE_TYPE_META,
  PENDING_EVIDENCE,
  SERVICE_CATALOG,
  SUGGESTED_SCENES,
  UNVERIFIED,
  type CompanyProfile,
  type Evidence,
  type PlatformRow,
  type QuoteConfig,
} from "./geo-data";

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

export function buildProposal(input: {
  project: string;
  profile: CompanyProfile;
  monitoring: PlatformRow[];
  evidence: Evidence[];
  config: QuoteConfig;
}) {
  const { profile: pf, config } = input;
  const diag = diagnose(input.monitoring);
  const claims = buildResearchClaims(diag);
  const research = summarizeResearch(input.evidence);
  const verification = summarizeVerification(claims, input.evidence);
  const quote = calcQuote(config);
  const o = diag.overall;
  const has = (k: string) => quote.lines.some((l) => l.key === k);
  const line = (k: string) => quote.lines.find((l) => l.key === k);
  const comp = pf.competitorName;

  const sections: ProposalSection[] = [
    {
      id: "background",
      title: "项目背景",
      blocks: [
        { kind: "p", text: `${pf.company}属于${pf.industry}行业，面向${pf.market}市场提供${pf.product}，目标买家为${pf.audience}。` },
        { kind: "p", text: `本项目「${input.project}」旨在了解品牌在 AI 搜索中的呈现情况，并以证据核验为基础决定 GEO 服务范围。` },
      ],
    },
    {
      id: "diagnosis",
      title: "品牌现状诊断",
      blocks: [
        {
          kind: "table",
          head: ["平台", "有效回答", "本品牌 提及/推荐/引用", `${comp} 提及/推荐/引用`],
          rows: [...diag.platforms, o].map((r) => [
            r.platform,
            String(r.answers),
            `${formatRate(r.brandRate)} / ${formatRate(r.brandRecommendRate)} / ${formatRate(r.brandCitationRate)}`,
            `${formatRate(r.competitorRate)} / ${formatRate(r.competitorRecommendRate)} / ${formatRate(r.competitorCitationRate)}`,
          ]),
        },
        { kind: "list", items: diag.conclusions },
        { kind: "p", note: true, text: "以上为演示监测样本，只反映当前样本中的品牌表现，不代表实际市场份额或采购意愿。" },
      ],
    },
    {
      id: "research",
      title: "买家调研及证据核验结论",
      blocks: [
        { kind: "p", text: research.verdict },
        {
          kind: "table",
          head: ["待核验命题", "核验状态"],
          rows: claims.map((c) => [c.title, EVIDENCE_STATUS_META[claimVerification(c.id, input.evidence)].label]),
        },
        {
          kind: "list",
          items: research.items.length
            ? research.items.map(
                (e) => `${e.title}【${EVIDENCE_TYPE_META[e.type].label}】来源：${e.source || UNVERIFIED}${e.date ? `，${e.date}` : ""}${e.url ? `（${e.url}）` : ""}。结论：${e.conclusion}。局限：${e.limitation || UNVERIFIED}`,
              )
            : [PENDING_EVIDENCE],
        },
        { kind: "p", text: "证据缺口（待补充证据）：" },
        { kind: "list", items: research.gaps.length ? research.gaps.map((g) => `${g.title}：${g.conclusion}`) : ["暂无已登记的证据缺口"] },
      ],
    },
    {
      id: "goals",
      title: "优化目标",
      blocks: [
        {
          kind: "list",
          items: [
            `缩小与${comp}在 AI 搜索中的提及差距（当前演示基线：本品牌 ${formatRate(o.brandRate)}，${comp} ${formatRate(o.competitorRate)}）。`,
            `提升被推荐与被引用的机会（当前演示基线：推荐率 ${formatRate(o.brandRecommendRate)}，引用率 ${formatRate(o.brandCitationRate)}）。`,
            `补齐 ${research.gaps.length} 个买家证据缺口，使后续判断有直接证据支撑。`,
          ],
        },
        { kind: "p", note: true, text: "目标为方向性目标，不承诺具体提升幅度；效果需按统一口径复测后评估。" },
      ],
    },
    {
      id: "strategy",
      title: "GEO 优化策略",
      blocks: [
        { kind: "list", items: quote.lines.length ? quote.lines.map((l) => `${l.name}：${SERVICE_CATALOG.find((s) => s.key === l.key)?.description ?? ""}`) : ["尚未选择服务项目，请在服务报价中配置。"] },
        ...(has("content")
          ? ([
              { kind: "p", text: `内容围绕 ${quote.scenes} 个核心采购场景展开，以下为建议方向示例，尚未经客户调研验证：` },
              {
                kind: "list",
                items: [
                  ...SUGGESTED_SCENES.slice(0, Math.min(quote.scenes, SUGGESTED_SCENES.length)).map((s) => `${s.en}（${s.zh}）：${s.note}`),
                  ...(quote.scenes > SUGGESTED_SCENES.length ? [`其余 ${quote.scenes - SUGGESTED_SCENES.length} 个场景待与客户确认`] : []),
                ],
              },
            ] as Block[])
          : []),
      ],
    },
    {
      id: "plan",
      title: "阶段性执行计划",
      blocks: [
        {
          kind: "table",
          head: ["阶段", "工作内容", "周期"],
          rows: [
            has("diagnosis") || has("knowledge")
              ? ["阶段一 · 基线与知识", [line("diagnosis")?.name, line("knowledge")?.name].filter(Boolean).join("、"), [line("diagnosis")?.duration, line("knowledge")?.duration].filter(Boolean).join(" + ")]
              : null,
            has("content") ? ["阶段二 · 内容建设", `${quote.pages} 页场景内容（${config.languages.join("、") || "未选择语种"}）`, `${config.contentMonths} 个月`] : null,
            has("thirdParty") ? ["阶段三 · 第三方资料", `${line("thirdParty")?.quantity} 篇第三方内容`, line("thirdParty")?.duration ?? ""] : null,
            has("monitoring") ? ["阶段四 · 效果监测", "ChatGPT / Google AI 固定问题集复测", `${quote.weeks} 周`] : null,
          ].filter((r): r is string[] => r !== null),
        },
      ],
    },
    {
      id: "deliverables",
      title: "服务内容与交付成果",
      blocks: [{ kind: "table", head: ["服务", "数量", "交付成果", "验收标准"], rows: quote.lines.map((l) => [l.name, `${l.quantity} ${l.unit}`, l.delivery, l.acceptance]) }],
    },
    {
      id: "metrics",
      title: "效果评估指标",
      blocks: [
        {
          kind: "list",
          items: [
            `AI 品牌提及率、推荐率、引用率（演示基线 ${formatRate(o.brandRate)} / ${formatRate(o.brandRecommendRate)} / ${formatRate(o.brandCitationRate)}）`,
            `与${comp}的提及、推荐、引用差距`,
            "品牌信息准确度与买家问题覆盖情况",
            "证据缺口补充数量与命题核验状态变化",
          ],
        },
        { kind: "p", note: true, text: "评估须使用同一问题集、同一平台和统一统计口径，指标变化不直接等同于服务因果效果。" },
      ],
    },
    {
      id: "timeline",
      title: "执行周期",
      blocks: [{ kind: "list", items: [`内容覆盖周期：${config.contentMonths} 个月`, `效果监测周期：${quote.weeks} 周`, "最终排期以双方确认的执行计划为准"] }],
    },
    {
      id: "budget",
      title: "项目预算",
      blocks: [
        {
          kind: "table",
          head: ["服务项目", "数量", "单价", "金额"],
          rows: [
            ...quote.lines.map((l) => [l.name, `${l.quantity} ${l.unit}（${l.detail}）`, `${formatYuan(l.unitPrice)} / ${l.unit}`, formatYuan(l.amount)]),
            ["PR 服务", config.pr, "待确认", config.pr === "不包含" ? "—" : "待确认"],
          ],
          foot: ["已确认小计", "", "", formatYuan(quote.subtotal)],
        },
        { kind: "p", note: true, text: "演示价格，人民币不含税。PR 金额待确认，不计入已确认小计；费用及最终交付内容待双方确认。" },
      ],
    },
  ];
  return { project: input.project, profile: pf, diag, quote, research, sections };
}

export type Proposal = ReturnType<typeof buildProposal>;

const num = (i: number) => String(i + 1).padStart(2, "0");

export function proposalToText(p: Proposal): string {
  const L: string[] = [`${p.project} · GEO 客户执行方案（演示草稿）`, ""];
  p.sections.forEach((s, i) => {
    L.push(`${num(i)} ${s.title}`);
    s.blocks.forEach((b) => {
      if (b.kind === "p") L.push(b.note ? `注：${b.text}` : b.text);
      else if (b.kind === "list") b.items.forEach((t) => L.push(`- ${t}`));
      else {
        L.push(b.head.join(" | "));
        b.rows.forEach((r) => L.push(r.join(" | ")));
        if (b.foot) L.push(b.foot.filter(Boolean).join("："));
      }
    });
    L.push("");
  });
  return L.join("\n");
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function proposalToHtml(p: Proposal): string {
  const body = p.sections
    .map((s, i) => {
      const blocks = s.blocks
        .map((b) => {
          if (b.kind === "p") return `<p${b.note ? ' class="muted"' : ""}>${esc(b.text)}</p>`;
          if (b.kind === "list") return `<ul>${b.items.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`;
          const foot = b.foot ? `<tr>${b.foot.map((c) => `<th>${esc(c)}</th>`).join("")}</tr>` : "";
          return `<table><tr>${b.head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}${foot}</table>`;
        })
        .join("");
      return `<h2>${num(i)} ${esc(s.title)}</h2>${blocks}`;
    })
    .join("");
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>${esc(p.project)} GEO 客户执行方案</title>
<style>body{font-family:"IBM Plex Sans","Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif;color:#2b2f36;max-width:860px;margin:40px auto;padding:0 24px;font-size:14px;line-height:1.8}
h1{font-size:24px;border-bottom:2px solid #2f6fe4;padding-bottom:16px}h2{font-size:17px;margin-top:32px;color:#2f6fe4}
table{border-collapse:collapse;width:100%;margin:8px 0}th,td{border:1px solid #e2e5ea;padding:8px 12px;text-align:left}th{background:#f4f5f7;font-weight:500}.muted{color:#7a808a;font-size:12px}
@media print{body{margin:0}}</style></head><body>
<h1>${esc(p.project)}<br>GEO 客户执行方案</h1><p class="muted">${esc(p.profile.company)} · 售前演示草稿 · 所有指标与价格为演示数据</p>${body}</body></html>`;
}
