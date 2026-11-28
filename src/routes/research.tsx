import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink, Pencil, Plus, Save, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { BrandLinkPanel } from "@/components/link/BrandLinkPanel";
import { BuyerResearchWorkflow } from "@/components/workspace/BuyerResearchWorkflow";
import { NextStep, PageHeading, SectionHeading } from "@/components/workspace/headings";
import {
  EVIDENCE_STATUS_META,
  EVIDENCE_TYPE_META,
  PENDING_EVIDENCE,
  SOURCE_TYPES,
  UNVERIFIED,
  type Evidence,
  type EvidenceType,
  type VerificationStatus,
} from "@/lib/geo-data";
import { evidenceRuleError } from "@/lib/proposal";
import { useWorkspace } from "@/lib/workspace-store";
import { displayValue, useLanguage } from "@/lib/i18n";
import { RESEARCH_SOURCE_EN, RESEARCH_TYPE_EN, RESEARCH_STATUS_EN } from "@/lib/research-labels";
import { safeSourceUrl, type ResearchSource } from "@/lib/buyer-research";

export const Route = createFileRoute("/research")({
  head: () => ({
    meta: [
      { title: "买家调研 · AI Brand Intelligence Studio" },
      { name: "description", content: "承接数据诊断发现，生成待核验命题，采集、分类并匹配证据，输出核验总结。" },
      { property: "og:title", content: "买家调研 · AI Brand Intelligence Studio" },
      { property: "og:description", content: "诊断命题 → 证据采集 → 证据分类 → 命题匹配 → 核验总结。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResearchPage,
});

type Draft = Omit<Evidence, "id">;
const EMPTY: Draft = {
  title: "",
  source: "",
  sourceType: "行业报告",
  url: "",
  date: "",
  collectedAt: "",
  audience: "",
  excerpt: "",
  conclusion: "",
  type: "indirect",
  status: "partial",
  claimId: "buyer-ai",
  matchReason: "",
  supports: "",
  limitation: "",
};
const TYPES: EvidenceType[] = ["direct", "indirect", "gap"];
const STATUSES: VerificationStatus[] = ["supported", "partial", "unverified", "contradicted"];



function ResearchPage() {
  const { locale, t } = useLanguage();
  const { evidence, setEvidence, researchQuestions: claims, researchSources, setResearchCompleted } = useWorkspace();
  const [stage, setStage] = useState(0);
  const [selected, setSelected] = useState<string[]>(() => claims.map((c) => c.id));
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [typeFilter, setTypeFilter] = useState<EvidenceType | "all">("all");
  const [statusFilter, setStatusFilter] = useState<VerificationStatus | "all">("all");
  const formRef = useRef<HTMLFormElement>(null);
  const shown = evidence.filter(
    (e) => selected.includes(e.claimId) && (typeFilter === "all" || e.type === typeFilter) && (statusFilter === "all" || e.status === statusFilter),
  );
  const claimTitle = (id: string) => {
    const claim = claims.find((c) => c.id === id);
    return claim ? locale === "en" ? claim.titleEn ?? claim.title : claim.title : t("待核实", "Unverified");
  };

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setError("");
  };
  const reset = () => {
    setDraft(EMPTY);
    setEditingId(null);
    setError("");
  };
  const startEdit = (e: Evidence) => {
    const { id, ...rest } = e;
    setDraft(rest);
    setEditingId(id);
    setError("");
    setStage(2);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    const clean = Object.fromEntries(
      Object.entries(draft).map(([k, v]) => [k, typeof v === "string" ? v.trim() : v]),
    ) as Draft;
    if (clean.type === "gap") {
      clean.status = "unverified";
      if (!clean.conclusion) clean.conclusion = PENDING_EVIDENCE;
    }
    if (!claims.some((c) => c.id === clean.claimId)) return setError(t("请关联具体研究问题。", "Link a specific research question."));
    if (clean.type !== "gap" && !safeSourceUrl(clean.url)) return setError(t("请填写有效的 HTTP/HTTPS 来源链接。", "Enter a valid HTTP/HTTPS source URL."));
    if (clean.type !== "gap" && (!clean.matchReason || !clean.excerpt)) return setError(t("请补充证据摘录和匹配理由。", "Enter an evidence excerpt and match rationale."));
    const problem = evidenceRuleError(clean, claims);
    if (problem) return setError(locale === "en" ? "Evidence validation failed. AI metrics require original AI answers; indirect evidence cannot be marked supported. A title, source URL and conclusion are required." : problem);
    if (editingId) {
      setEvidence(evidence.map((e) => (e.id === editingId ? { ...clean, id: editingId } : e)));
      toast.success(t("证据已更新", "Evidence updated"));
    } else {
      setEvidence([...evidence, { ...clean, id: crypto.randomUUID() }]);
      toast.success(t("证据已添加", "Evidence added"));
    }
    reset();
    setResearchCompleted([]);
  };
  const remove = (e: Evidence) => {
    setEvidence(evidence.filter((x) => x.id !== e.id));
    if (editingId === e.id) reset();
    setResearchCompleted([]);
    toast(t("证据已删除", "Evidence deleted"), { description: e.title });
  };
  const isGap = draft.type === "gap";
  const extractSource = (source: ResearchSource) => {
    setDraft({ ...EMPTY, title: source.title, source: source.source, sourceType: source.sourceType, url: source.url, date: source.date, claimId: source.questionId, retrievalSourceId: source.id, collectedAt: new Date().toISOString() });
    setEditingId(null); setError(""); setStage(2);
  };

  return (
    <>
      <PageHeading
        label="02 · BUYER RESEARCH"
        title={t("买家调研", "Buyer Research")}
        description={t("围绕品牌业务问题，研究目标买家的需求、关注重点与决策行为，通过公开资料的证据搜索、提取、匹配与分析，为 GEO 策略及客户方案提供依据。", "Research target buyers’ needs, priorities and decision behavior around brand questions, using public-source evidence search, extraction, matching and analysis to inform GEO strategy and client proposals.")}
      />

      <BuyerResearchWorkflow stage={stage} setStage={setStage} selected={selected} setSelected={setSelected} onExtract={extractSource} />

      {stage === 2 && <>
      <SectionHeading
        title={editingId ? t("编辑证据", "Edit evidence") : t("证据提取与录入", "Evidence extraction and entry")}
        subtitle={t("每条证据需关联一个诊断命题，并说明匹配理由", "Link each evidence record to a research question with a match rationale")}
        extra={editingId ? <span className="pending-tag">{t("正在编辑", "Editing")}</span> : undefined}
      />
      <form ref={formRef} className={`form-section ${editingId ? "is-editing" : ""}`} onSubmit={submit} noValidate>
        <div className="form-grid">
          <div className="field-wide"><label className="field-label" htmlFor="e-retrieval">{t("使用已核验来源", "Use a verified source")}</label><select id="e-retrieval" className="native-select" value={draft.retrievalSourceId ?? ""} onChange={(event) => { const source = researchSources.find((s) => s.id === event.target.value); if (source) extractSource(source); else setDraft({ ...EMPTY, claimId: selected[0] ?? claims[0]?.id ?? "" }); }}><option value="">{t("手动录入证据", "Enter evidence manually")}</option>{researchSources.filter((s) => s.access === "verified").map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</select></div>
          <div className="field-wide">
            <span className="field-label">{t("证据分类", "Evidence classification")} <span>*</span></span>
            <div className="type-options" role="radiogroup" aria-label={t("证据分类", "Evidence classification")}>
              {TYPES.map((t) => (
                <label key={t} className={`type-option ${draft.type === t ? "is-selected" : ""}`}>
                  <input type="radio" name="evidence-type" value={t} checked={draft.type === t} onChange={() => set("type", t)} />
                  <span>
                    <strong>{(locale === "en" ? RESEARCH_TYPE_EN[t].label : EVIDENCE_TYPE_META[t].label)}</strong>
                    <small>{(locale === "en" ? RESEARCH_TYPE_EN[t].rule : EVIDENCE_TYPE_META[t].rule)}</small>
                  </span>
                </label>
              ))}
            </div>
          </div>
          <div className="field-wide">
            <label className="field-label" htmlFor="e-claim">{t("关联命题", "Linked research question")} <span>*</span></label>
            <select id="e-claim" className="native-select" value={draft.claimId} onChange={(e) => set("claimId", e.target.value)}>
              <option value="">{t("选择研究问题", "Select a research question")}</option>
              {claims.map((c, i) => <option key={c.id} value={c.id}>H{i + 1} · {claimTitle(c.id)}</option>)}
            </select>
          </div>
          <div className="field-wide">
            <label className="field-label" htmlFor="e-title">{isGap ? t("缺口问题", "Gap question") : t("证据名称", "Evidence title")} <span>*</span></label>
            <Input id="e-title" value={draft.title} onChange={(e) => set("title", e.target.value)} placeholder={isGap ? t("例如：目标人群是否使用 AI 比较供应商报价", "For example: do target buyers use AI to compare supplier quotes?") : t("研究、页面或回答的原始标题", "Original title of the study, page or answer")} />
          </div>
          {!isGap && (
            <>
              <div>
                <label className="field-label" htmlFor="e-stype">{t("来源类型", "Source type")}</label>
                <select id="e-stype" className="native-select" value={draft.sourceType} onChange={(e) => set("sourceType", e.target.value)}>
                  {SOURCE_TYPES.map((s) => <option key={s} value={s}>{locale === "en" ? RESEARCH_SOURCE_EN[s] ?? s : s}</option>)}
                </select>
              </div>
              <div>
                <label className="field-label" htmlFor="e-status">{t("核验状态", "Verification status")}</label>
                <select id="e-status" className="native-select" value={draft.status} onChange={(e) => set("status", e.target.value as VerificationStatus)}>
                  {STATUSES.map((s) => <option key={s} value={s}>{(locale === "en" ? RESEARCH_STATUS_EN[s] : EVIDENCE_STATUS_META[s].label)}</option>)}
                </select>
              </div>
              <div>
                <label className="field-label" htmlFor="e-source">{t("机构 / 来源", "Publisher / source")}</label>
                <Input id="e-source" value={draft.source} onChange={(e) => set("source", e.target.value)} placeholder={t("例如：Google × National Research Group", "For example: Google \u00d7 National Research Group")} />
              </div>
              <div>
                <label className="field-label" htmlFor="e-url">{t("原始链接", "Original URL")} <span>*</span></label>
                <Input id="e-url" type="url" value={draft.url} onChange={(e) => set("url", e.target.value)} placeholder="https://" />
              </div>
              <div>
                <label className="field-label" htmlFor="e-date">{t("发布日期", "Publication date")}</label>
                <Input id="e-date" value={draft.date} onChange={(e) => set("date", e.target.value)} placeholder={t("例如：2025年10月", "For example: October 2025")} />
              </div>
              <div>
                <label className="field-label" htmlFor="e-collected">{t("采集时间", "Collected at")}</label>
                <Input id="e-collected" value={draft.collectedAt} onChange={(e) => set("collectedAt", e.target.value)} placeholder={t("例如：2026-11-27", "For example: 2026-11-27")} />
              </div>
              <div className="field-wide">
                <label className="field-label" htmlFor="e-excerpt">{t("证据摘录（原文）", "Evidence excerpt (original or accurate summary)")}</label>
                <Textarea id="e-excerpt" value={draft.excerpt} onChange={(e) => set("excerpt", e.target.value)} placeholder={t("摘录原文，不改写、不推断", "Enter an original excerpt or accurate summary, without inference")} />
              </div>
            </>
          )}
          <div>
            <label className="field-label" htmlFor="e-audience">{t("调查对象", "Audience")}</label>
            <Input id="e-audience" value={draft.audience} onChange={(e) => set("audience", e.target.value)} placeholder={t("例如：美国 B2B 采购决策参与者", "For example: US B2B purchase decision-makers")} />
          </div>
          <div>
            <label className="field-label" htmlFor="e-match">{t("匹配理由", "Match rationale")}</label>
            <Input id="e-match" value={draft.matchReason} onChange={(e) => set("matchReason", e.target.value)} placeholder={t("为何与该命题相关、覆盖到什么程度", "Explain relevance and coverage for this question")} />
          </div>
          <div className="field-wide">
            <label className="field-label" htmlFor="e-conclusion">{t("结论", "Conclusion")} {!isGap && <span>*</span>}</label>
            <Textarea id="e-conclusion" value={draft.conclusion} onChange={(e) => set("conclusion", e.target.value)} placeholder={isGap ? t(`留空则显示「${PENDING_EVIDENCE}」`, "Leave blank to show Evidence needed") : t("只记录原文可核验的结论", "Only record conclusions verifiable from the source")} />
          </div>
          {!isGap && (
            <div>
              <label className="field-label" htmlFor="e-supports">{t("支持判断", "Supported judgment")}</label>
              <Textarea id="e-supports" value={draft.supports} onChange={(e) => set("supports", e.target.value)} />
            </div>
          )}
          <div className={isGap ? "field-wide" : undefined}>
            <label className="field-label" htmlFor="e-limitation">{isGap ? t("缺口说明", "Gap description") : t("局限", "Limitation")}</label>
            <Textarea id="e-limitation" value={draft.limitation} onChange={(e) => set("limitation", e.target.value)} />
          </div>
          {!isGap && ([ ["reliability", "来源可信度（独立于证据类型）", "Source reliability (separate from evidence type)"], ["relevance", "相关性评估", "Relevance assessment"], ["recency", "时效性评估", "Recency assessment"] ] as const).map(([key, zh, en]) => <div key={key}><label className="field-label" htmlFor={`e-${key}`}>{t(zh, en)}</label><Textarea id={`e-${key}`} value={draft[key] ?? ""} onChange={(e) => set(key, e.target.value)} /></div>)}
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions">
          {editingId && <Button type="button" variant="outline" onClick={reset}>{t("取消编辑", "Cancel editing")}</Button>}
          <Button type="submit">{editingId ? <><Save /> {t("保存修改", "Save changes")}</> : <><Plus /> {t("添加证据", "Add evidence")}</>}</Button>
        </div>
      </form>
      <div className="form-actions"><Button variant="outline" onClick={() => setStage(3)}>{t("查看证据匹配", "View evidence matching")}</Button></div>
      </>}

      {stage === 3 && <>
      <SectionHeading title={t("03 证据匹配与分类", "03 Evidence Matching & Classification")} subtitle={`${t("显示", "Showing")} ${shown.length} / ${evidence.length}`} />
      <div className="filter-bar" role="group" aria-label={t("证据筛选", "Evidence filters")}>
        <label>
          {t("证据类型", "Evidence type")}
          <select className="native-select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as EvidenceType | "all")}>
            <option value="all">{t("全部", "All")}</option>
            {TYPES.map((t) => <option key={t} value={t}>{(locale === "en" ? RESEARCH_TYPE_EN[t].label : EVIDENCE_TYPE_META[t].label)}</option>)}
          </select>
        </label>
        <label>
          {t("核验状态", "Verification status")}
          <select className="native-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as VerificationStatus | "all")}>
            <option value="all">{t("全部", "All")}</option>
            {STATUSES.map((s) => <option key={s} value={s}>{(locale === "en" ? RESEARCH_STATUS_EN[s] : EVIDENCE_STATUS_META[s].label)}</option>)}
          </select>
        </label>
      </div>
      <div className="evidence-list">
        {shown.length === 0 && <p className="pending-evidence panel">{t(PENDING_EVIDENCE, "Evidence needed")}</p>}
        {shown.map((e) => (
          <EvidenceCard key={e.id} e={e} claim={claimTitle(e.claimId)} onEdit={() => startEdit(e)} onDelete={() => remove(e)} />
        ))}
      </div>
      </>}

      <BrandLinkPanel />
      <NextStep to="/quotation" title={t("下一步：服务报价", "Next: Service Pricing")} subtitle={t("根据品牌问题、买家需求与证据缺口确定服务范围", "Define service scope from brand challenges, buyer needs and evidence gaps")} />
    </>
  );
}

function EvidenceCard({ e, claim, onEdit, onDelete }: { e: Evidence; claim: string; onEdit: () => void; onDelete: () => void }) {
  const { t, locale } = useLanguage();
  const or = (v: string) => displayValue(v, locale).trim() || t("待核实", "Unverified");
  const isGap = e.type === "gap";
  return (
    <article className={`evidence-card ${e.type}`} data-testid={`evidence-${e.id}`}>
      <div className="evidence-card-head">
        <h3>{displayValue(e.title, locale)}</h3>
        <div className="evidence-actions">
          <Button variant="ghost" size="icon" aria-label={`${t("编辑证据", "Edit evidence")}: ${e.title}`} onClick={onEdit}><Pencil size={15} /></Button>
          <Button variant="ghost" size="icon" aria-label={`${t("删除证据", "Delete evidence")}: ${e.title}`} onClick={onDelete}><Trash2 size={15} /></Button>
        </div>
      </div>
      <div className="evidence-meta">
        <span className={`evidence-type ${e.type}`}>{(locale === "en" ? RESEARCH_TYPE_EN[e.type].label : EVIDENCE_TYPE_META[e.type].label)}</span>
        <span className={`status-badge ${e.status}`}>{(locale === "en" ? RESEARCH_STATUS_EN[e.status] : EVIDENCE_STATUS_META[e.status].label)}</span>
        {!isGap && <span>{locale === "en" ? RESEARCH_SOURCE_EN[e.sourceType] ?? or(e.sourceType) : or(e.sourceType)}</span>}
        {!isGap && <span>{or(e.source)}</span>}
        {!isGap && <span>{t("发布", "Published")} {or(e.date)}</span>}
        {!isGap && <span>{t("采集", "Collected")} {or(e.collectedAt)}</span>}
      </div>
      {!isGap && e.excerpt && <blockquote className="evidence-excerpt">{displayValue(e.excerpt, locale)}</blockquote>}
      <p className={e.conclusion === PENDING_EVIDENCE ? "pending-evidence" : undefined}>{displayValue(e.conclusion, locale)}</p>
      <dl className="evidence-fields">
        <div><dt>{t("关联命题", "Linked research question")}</dt><dd>{claim}</dd></div>
        <div><dt>{t("调查对象", "Audience")}</dt><dd>{or(e.audience)}</dd></div>
        <div><dt>{t("匹配理由", "Match rationale")}</dt><dd>{or(e.matchReason)}</dd></div>
        {!isGap && <div><dt>{t("支持判断", "Supported judgment")}</dt><dd>{or(e.supports)}</dd></div>}
        <div><dt>{isGap ? t("缺口说明", "Gap description") : t("局限", "Limitation")}</dt><dd>{or(e.limitation)}</dd></div>
        {!isGap && <>
          <div><dt>{t("来源可信度", "Source reliability")}</dt><dd>{e.reliability || t("待评估", "Not assessed")}</dd></div>
          <div><dt>{t("相关性", "Relevance")}</dt><dd>{e.relevance || t("待评估", "Not assessed")}</dd></div>
          <div><dt>{t("时效性", "Recency")}</dt><dd>{e.recency || t("待评估", "Not assessed")}</dd></div>
        </>}
      </dl>
      {safeSourceUrl(e.url) ? (
        <a className="source-link" href={e.url} target="_blank" rel="noopener noreferrer">{t("查看原始链接", "View original source")} <ExternalLink size={11} /></a>
      ) : (
        <span className="source-link pending-evidence">{t("来源：待补充证据", "Source: Evidence needed")}</span>
      )}
    </article>
  );
}
