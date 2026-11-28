import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Copy, Download, Pencil, Printer, Save, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PageHeading } from "@/components/workspace/headings";
import { displayValue, useLanguage } from "@/lib/i18n";
import { money } from "@/lib/service-labels";
import { buildProposal, proposalToHtml, proposalToText, type Block } from "@/lib/proposal";
import { useWorkspace } from "@/lib/workspace-store";

export const Route = createFileRoute("/proposal")({
  head: () => ({
    meta: [
      { title: "客户方案 · AI Brand Intelligence Studio" },
      { name: "description", content: "读取诊断、调研与报价结果，生成结构化 GEO 客户执行方案，支持复制、导出与 PDF。" },
      { property: "og:title", content: "客户方案 · AI Brand Intelligence Studio" },
      { property: "og:description", content: "为什么做、怎么做、交付什么、如何评估效果。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProposalPage,
});

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const copied = document.execCommand("copy");
    ta.remove();
    if (!copied) throw new Error("Copy failed");
  }
}

function BlockView({ b }: { b: Block }) {
  if (b.kind === "p") return <p className={b.note ? "proposal-note" : undefined}>{b.text}</p>;
  if (b.kind === "list")
    return (
      <ul>
        {b.items.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    );
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>{b.head.map((h) => <th key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {b.rows.map((r, i) => (
            <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>
          ))}
        </tbody>
        {b.foot && (
          <tfoot>
            <tr>
              <td colSpan={b.foot.length - 1}>{b.foot[0]}</td>
              <td className="highlight" data-testid="proposal-subtotal">{b.foot[b.foot.length - 1]}</td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

function ProposalPage() {
  const ws = useWorkspace();
  const { locale, t } = useLanguage();
  const p = buildProposal(ws, locale);
  const [editing, setEditing] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const editSection = (id: string) => {
    setEditing(id);
    setNote(ws.proposalNotes[locale]?.[id] ?? "");
  };
  const saveNote = () => {
    if (!editing) return;
    const notes = { ...ws.proposalNotes[locale], [editing]: note.trim() };
    ws.setProposalNotes({ ...ws.proposalNotes, [locale]: notes });
    setEditing(null);
    toast.success(t("方案修改已保存", "Proposal changes saved"));
  };

  const onCopy = async () => {
    try {
      await copyText(proposalToText(p));
      toast.success(t("完整方案已复制", "Full proposal copied"));
    } catch {
      toast.error(t("复制失败，请使用导出 HTML 保存方案。", "Copy failed. Export HTML to save the proposal."));
    }
  };
  const onExport = () => {
    const url = URL.createObjectURL(new Blob([proposalToHtml(p)], { type: "text/html;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${p.project}-${locale === "en" ? "GEO-client-proposal" : "GEO客户方案"}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success(t("方案已导出", "Proposal exported"));
  };

  return (
    <>
      <PageHeading
        label="04 · CLIENT PROPOSAL"
        title={t("客户方案生成", "Client Proposal")}
        description={t("整合品牌诊断、买家研究与服务报价，形成包含目标、策略、交付、排期和费用的 GEO 客户方案。", "Combine brand diagnosis, buyer research and service pricing into a GEO client proposal covering objectives, strategy, deliverables, timeline and budget.")}
        action={
          <div className="page-actions">
            <Button variant="outline" onClick={() => editSection(p.sections[0]?.id ?? "background")}>
              <Pencil /> {t("编辑方案", "Edit proposal")}
            </Button>
            <Button variant="outline" onClick={onCopy}>
              <Copy /> {t("复制方案", "Copy proposal")}
            </Button>
            <Button variant="outline" onClick={() => window.print()}>
              <Printer /> {t("导出 PDF", "Export PDF")}
            </Button>
            <Button onClick={onExport}>
              <Download /> {t("导出 HTML", "Export HTML")}
            </Button>
          </div>
        }
      />
      <div className="no-print mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-border py-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5"><Check size={14} />{t("当前项目资料", "Current project data")}</span>
        <Button asChild variant="link" size="sm"><Link to="/diagnosis">{t("数据诊断", "Data Diagnosis")}</Link></Button>
        <Button asChild variant="link" size="sm"><Link to="/research">{t("买家调研", "Buyer Research")}</Link></Button>
        <Button asChild variant="link" size="sm"><Link to="/quotation">{t("服务报价", "Service Pricing")}</Link></Button>
      </div>
      <div className="proposal-layout">
        <nav className="proposal-nav" aria-label={t("方案目录", "Proposal contents")}>
          {p.sections.map((s, i) => (
            <a key={s.id} href={`#section-${s.id}`}>
              {String(i + 1).padStart(2, "0")}　{s.title}
            </a>
          ))}
        </nav>
        <article className="proposal-paper" id="proposal-paper">
          <header className="proposal-cover">
            <span className="pending-tag">{t("客户执行方案 · 演示草稿", "Client proposal · demo draft")}</span>
            <h2>
              {p.project}
              <br />
              {t("GEO 客户执行方案", "GEO Client Proposal")}
            </h2>
            <p>
              {displayValue(p.profile.company, locale)} · {t("已确认预算", "Confirmed budget")} {money(p.quote.subtotal, locale)}
            </p>
          </header>
          {p.sections.map((s, i) => (
            <section className="proposal-section" id={`section-${s.id}`} key={s.id}>
              <div className="flex items-start justify-between gap-3">
              <h3>
                <span>{String(i + 1).padStart(2, "0")}</span>
                {s.title}
              </h3>
              <Button variant="ghost" size="icon" className="no-print shrink-0" aria-label={t(`编辑${s.title}`, `Edit ${s.title}`)} title={t("编辑补充说明", "Edit client notes")} onClick={() => editSection(s.id)}><Pencil size={15} /></Button>
              </div>
              {s.blocks.map((b, j) => (
                <BlockView b={b} key={j} />
              ))}
            </section>
          ))}
        </article>
      </div>
      {editing && <div className="modal-backdrop no-print"><section className="workspace-modal" role="dialog" aria-modal="true" aria-labelledby="proposal-edit-title">
        <div className="section-heading"><h2 id="proposal-edit-title">{t("编辑方案", "Edit proposal")}</h2><Button variant="ghost" size="icon" aria-label={t("关闭", "Close")} onClick={() => setEditing(null)}><X /></Button></div>
        <label className="field-label" htmlFor="proposal-edit-section">{t("方案章节", "Proposal section")}</label>
        <select id="proposal-edit-section" className="native-select mb-5" value={editing} onChange={(event) => editSection(event.target.value)}>{p.sections.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</select>
        <label className="field-label" htmlFor="proposal-note">{t("客户补充说明", "Client notes")}</label>
        <Textarea id="proposal-note" rows={7} value={note} onChange={(event) => setNote(event.target.value)} />
        <div className="modal-actions"><Button variant="outline" onClick={() => setEditing(null)}>{t("取消", "Cancel")}</Button><Button onClick={saveNote}><Save />{t("保存修改", "Save changes")}</Button></div>
      </section></div>}
    </>
  );
}
