import { createFileRoute } from "@tanstack/react-router";
import { Bot, CircleAlert, CircleCheck, ExternalLink, Lightbulb, Pencil, Plus, Save, SearchX, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AgentRunDialog } from "@/components/workspace/AgentRunDialog";
import { NextStep, PageHeading, SectionHeading } from "@/components/workspace/headings";
import { buildResearchClaims, claimVerification, diagnose } from "@/lib/geo-calc";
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
import { evidenceRuleError, summarizeVerification } from "@/lib/proposal";
import { useWorkspace } from "@/lib/workspace-store";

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

const or = (v: string) => (v.trim() ? v : UNVERIFIED);

function ResearchPage() {
  const { evidence, setEvidence, monitoring } = useWorkspace();
  const claims = buildResearchClaims(diagnose(monitoring));
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [typeFilter, setTypeFilter] = useState<EvidenceType | "all">("all");
  const [statusFilter, setStatusFilter] = useState<VerificationStatus | "all">("all");
  const [agentOpen, setAgentOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const summary = summarizeVerification(claims, evidence);
  const shown = evidence.filter(
    (e) => (typeFilter === "all" || e.type === typeFilter) && (statusFilter === "all" || e.status === statusFilter),
  );
  const claimTitle = (id: string) => claims.find((c) => c.id === id)?.title ?? UNVERIFIED;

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
    const problem = evidenceRuleError(clean, claims);
    if (problem) return setError(problem);
    if (editingId) {
      setEvidence(evidence.map((e) => (e.id === editingId ? { ...clean, id: editingId } : e)));
      toast.success("证据已更新");
    } else {
      setEvidence([...evidence, { ...clean, id: crypto.randomUUID() }]);
      toast.success("证据已添加");
    }
    reset();
  };
  const remove = (e: Evidence) => {
    setEvidence(evidence.filter((x) => x.id !== e.id));
    if (editingId === e.id) reset();
    toast("证据已删除", { description: e.title });
  };
  const isGap = draft.type === "gap";

  return (
    <>
      <PageHeading
        label="02 · BUYER RESEARCH"
        title="买家调研"
        description="承接数据诊断的发现，把问题转为待核验命题，再用可追溯的证据逐条核验。竞品表现对比请在数据诊断中查看。"
        action={
          <Button variant="outline" onClick={() => setAgentOpen(true)}>
            <Bot /> Buyer Research Agent
          </Button>
        }
      />

      <SectionHeading title="调研任务：待核验命题" subtitle="由数据诊断结果自动生成，诊断数据修改后同步更新" />
      <div className="claim-grid">
        {claims.map((c, i) => {
          const status = claimVerification(c.id, evidence);
          const linked = evidence.filter((e) => e.claimId === c.id).length;
          return (
            <article className="claim-card" key={c.id} data-testid={`claim-${c.id}`}>
              <div className="claim-head">
                <span className="claim-index">H{i + 1}</span>
                <span className={`status-badge ${status}`}>{EVIDENCE_STATUS_META[status].label}</span>
              </div>
              <h3>{c.title}</h3>
              <p>{c.detail}</p>
              <p className="claim-req">{c.evidenceRequirement}</p>
              <span className="claim-meta">
                {c.kind === "ai-metric" ? "AI 指标命题" : "买家行为命题"} · 关联 {linked} 条记录
              </span>
            </article>
          );
        })}
      </div>

      <SectionHeading title="调研总结" subtitle="按证据强度分别汇总，不把相关性解释为因果" />
      <div className="research-summary four">
        <SummaryPanel icon={<CircleCheck size={15} className="text-success" />} title="有直接证据支持的结论" items={summary.direct} />
        <SummaryPanel icon={<CircleAlert size={15} className="text-warm" />} title="只有间接证据支持的结论" items={summary.indirect} />
        <SummaryPanel icon={<SearchX size={15} className="text-warm" />} title="仍需验证的问题" items={summary.open} />
        <SummaryPanel icon={<Lightbulb size={15} className="text-primary" />} title="后续研究建议" items={summary.next} />
      </div>

      <SectionHeading
        title={editingId ? "编辑证据" : "证据采集"}
        subtitle="每条证据需关联一个诊断命题，并说明匹配理由"
        extra={editingId ? <span className="pending-tag">正在编辑</span> : undefined}
      />
      <form ref={formRef} className={`form-section ${editingId ? "is-editing" : ""}`} onSubmit={submit} noValidate>
        <div className="form-grid">
          <div className="field-wide">
            <span className="field-label">证据分类 <span>*</span></span>
            <div className="type-options" role="radiogroup" aria-label="证据分类">
              {TYPES.map((t) => (
                <label key={t} className={`type-option ${draft.type === t ? "is-selected" : ""}`}>
                  <input type="radio" name="evidence-type" value={t} checked={draft.type === t} onChange={() => set("type", t)} />
                  <span>
                    <strong>{EVIDENCE_TYPE_META[t].label}</strong>
                    <small>{EVIDENCE_TYPE_META[t].rule}</small>
                  </span>
                </label>
              ))}
            </div>
          </div>
          <div className="field-wide">
            <label className="field-label" htmlFor="e-claim">关联命题 <span>*</span></label>
            <select id="e-claim" className="native-select" value={draft.claimId} onChange={(e) => set("claimId", e.target.value)}>
              {claims.map((c, i) => <option key={c.id} value={c.id}>H{i + 1} · {c.title}</option>)}
            </select>
          </div>
          <div className="field-wide">
            <label className="field-label" htmlFor="e-title">{isGap ? "缺口问题" : "证据名称"} <span>*</span></label>
            <Input id="e-title" value={draft.title} onChange={(e) => set("title", e.target.value)} placeholder={isGap ? "例如：目标人群是否使用 AI 比较供应商报价" : "研究、页面或回答的原始标题"} />
          </div>
          {!isGap && (
            <>
              <div>
                <label className="field-label" htmlFor="e-stype">来源类型</label>
                <select id="e-stype" className="native-select" value={draft.sourceType} onChange={(e) => set("sourceType", e.target.value)}>
                  {SOURCE_TYPES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="field-label" htmlFor="e-status">核验状态</label>
                <select id="e-status" className="native-select" value={draft.status} onChange={(e) => set("status", e.target.value as VerificationStatus)}>
                  {STATUSES.map((s) => <option key={s} value={s}>{EVIDENCE_STATUS_META[s].label}</option>)}
                </select>
              </div>
              <div>
                <label className="field-label" htmlFor="e-source">机构 / 来源</label>
                <Input id="e-source" value={draft.source} onChange={(e) => set("source", e.target.value)} placeholder="例如：Google × National Research Group" />
              </div>
              <div>
                <label className="field-label" htmlFor="e-url">原始链接 <span>*</span></label>
                <Input id="e-url" type="url" value={draft.url} onChange={(e) => set("url", e.target.value)} placeholder="https://" />
              </div>
              <div>
                <label className="field-label" htmlFor="e-date">发布日期</label>
                <Input id="e-date" value={draft.date} onChange={(e) => set("date", e.target.value)} placeholder="例如：2025年10月" />
              </div>
              <div>
                <label className="field-label" htmlFor="e-collected">采集时间</label>
                <Input id="e-collected" value={draft.collectedAt} onChange={(e) => set("collectedAt", e.target.value)} placeholder="例如：2026-11-27" />
              </div>
              <div className="field-wide">
                <label className="field-label" htmlFor="e-excerpt">证据摘录（原文）</label>
                <Textarea id="e-excerpt" value={draft.excerpt} onChange={(e) => set("excerpt", e.target.value)} placeholder="摘录原文，不改写、不推断" />
              </div>
            </>
          )}
          <div>
            <label className="field-label" htmlFor="e-audience">调查对象</label>
            <Input id="e-audience" value={draft.audience} onChange={(e) => set("audience", e.target.value)} placeholder="例如：美国 B2B 采购决策参与者" />
          </div>
          <div>
            <label className="field-label" htmlFor="e-match">匹配理由</label>
            <Input id="e-match" value={draft.matchReason} onChange={(e) => set("matchReason", e.target.value)} placeholder="为何与该命题相关、覆盖到什么程度" />
          </div>
          <div className="field-wide">
            <label className="field-label" htmlFor="e-conclusion">结论 {!isGap && <span>*</span>}</label>
            <Textarea id="e-conclusion" value={draft.conclusion} onChange={(e) => set("conclusion", e.target.value)} placeholder={isGap ? `留空则显示「${PENDING_EVIDENCE}」` : "只记录原文可核验的结论"} />
          </div>
          {!isGap && (
            <div>
              <label className="field-label" htmlFor="e-supports">支持判断</label>
              <Textarea id="e-supports" value={draft.supports} onChange={(e) => set("supports", e.target.value)} />
            </div>
          )}
          <div className={isGap ? "field-wide" : undefined}>
            <label className="field-label" htmlFor="e-limitation">{isGap ? "缺口说明" : "局限"}</label>
            <Textarea id="e-limitation" value={draft.limitation} onChange={(e) => set("limitation", e.target.value)} />
          </div>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions">
          {editingId && <Button type="button" variant="outline" onClick={reset}>取消编辑</Button>}
          <Button type="submit">{editingId ? <><Save /> 保存修改</> : <><Plus /> 添加证据</>}</Button>
        </div>
      </form>

      <SectionHeading title="证据匹配" subtitle={`显示 ${shown.length} / ${evidence.length} 条`} />
      <div className="filter-bar" role="group" aria-label="证据筛选">
        <label>
          证据类型
          <select className="native-select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as EvidenceType | "all")}>
            <option value="all">全部</option>
            {TYPES.map((t) => <option key={t} value={t}>{EVIDENCE_TYPE_META[t].label}</option>)}
          </select>
        </label>
        <label>
          核验状态
          <select className="native-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as VerificationStatus | "all")}>
            <option value="all">全部</option>
            {STATUSES.map((s) => <option key={s} value={s}>{EVIDENCE_STATUS_META[s].label}</option>)}
          </select>
        </label>
      </div>
      <div className="evidence-list">
        {shown.length === 0 && <p className="pending-evidence panel">{PENDING_EVIDENCE}</p>}
        {shown.map((e) => (
          <EvidenceCard key={e.id} e={e} claim={claimTitle(e.claimId)} onEdit={() => startEdit(e)} onDelete={() => remove(e)} />
        ))}
      </div>

      <NextStep to="/quotation" title="下一步：服务报价" subtitle="根据诊断差距与证据缺口推荐服务组合" />
      {agentOpen && (
        <AgentRunDialog
          kind="research"
          onClose={() => setAgentOpen(false)}
          summary={`演示结果：${claims.length} 个命题，${evidence.filter((e) => e.type !== "gap").length} 条证据，${evidence.filter((e) => e.type === "gap").length} 个证据缺口。未执行真实搜索。`}
        />
      )}
    </>
  );
}

function SummaryPanel({ icon, title, items }: { icon: React.ReactNode; title: string; items: string[] }) {
  return (
    <section className="panel">
      <h3>{icon}{title}</h3>
      {items.length ? <ul>{items.map((s) => <li key={s}>{s}</li>)}</ul> : <p className="pending-evidence">{PENDING_EVIDENCE}</p>}
    </section>
  );
}

function EvidenceCard({ e, claim, onEdit, onDelete }: { e: Evidence; claim: string; onEdit: () => void; onDelete: () => void }) {
  const isGap = e.type === "gap";
  return (
    <article className={`evidence-card ${e.type}`} data-testid={`evidence-${e.id}`}>
      <div className="evidence-card-head">
        <h3>{e.title}</h3>
        <div className="evidence-actions">
          <Button variant="ghost" size="icon" aria-label={`编辑证据：${e.title}`} onClick={onEdit}><Pencil size={15} /></Button>
          <Button variant="ghost" size="icon" aria-label={`删除证据：${e.title}`} onClick={onDelete}><Trash2 size={15} /></Button>
        </div>
      </div>
      <div className="evidence-meta">
        <span className={`evidence-type ${e.type}`}>{EVIDENCE_TYPE_META[e.type].label}</span>
        <span className={`status-badge ${e.status}`}>{EVIDENCE_STATUS_META[e.status].label}</span>
        {!isGap && <span>{or(e.sourceType)}</span>}
        {!isGap && <span>{or(e.source)}</span>}
        {!isGap && <span>发布 {or(e.date)}</span>}
        {!isGap && <span>采集 {or(e.collectedAt)}</span>}
      </div>
      {!isGap && e.excerpt && <blockquote className="evidence-excerpt">{e.excerpt}</blockquote>}
      <p className={e.conclusion === PENDING_EVIDENCE ? "pending-evidence" : undefined}>{e.conclusion}</p>
      <dl className="evidence-fields">
        <div><dt>关联命题</dt><dd>{claim}</dd></div>
        <div><dt>调查对象</dt><dd>{or(e.audience)}</dd></div>
        <div><dt>匹配理由</dt><dd>{or(e.matchReason)}</dd></div>
        {!isGap && <div><dt>支持判断</dt><dd>{or(e.supports)}</dd></div>}
        <div><dt>{isGap ? "缺口说明" : "局限"}</dt><dd>{or(e.limitation)}</dd></div>
      </dl>
      {e.url ? (
        <a className="source-link" href={e.url} target="_blank" rel="noopener noreferrer">查看原始链接 <ExternalLink size={11} /></a>
      ) : (
        <span className="source-link pending-evidence">来源：{PENDING_EVIDENCE}</span>
      )}
    </article>
  );
}
