import { createFileRoute } from "@tanstack/react-router";
import { Bot, Copy, Download, Printer } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { AgentRunDialog } from "@/components/workspace/AgentRunDialog";
import { PageHeading } from "@/components/workspace/headings";
import { formatYuan } from "@/lib/geo-calc";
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
    document.execCommand("copy");
    ta.remove();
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
  const p = buildProposal(ws);
  const [agentOpen, setAgentOpen] = useState(false);

  const onCopy = async () => {
    await copyText(proposalToText(p));
    toast.success("完整方案已复制");
  };
  const onExport = () => {
    const url = URL.createObjectURL(new Blob([proposalToHtml(p)], { type: "text/html;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${p.project}-GEO客户方案.html`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("方案已导出");
  };

  return (
    <>
      <PageHeading
        label="04 · CLIENT PROPOSAL"
        title="客户方案生成"
        description="读取前三个模块的结果：为什么做、怎么做、交付什么、如何评估效果。修改任何模块后自动同步。"
        action={
          <div className="page-actions">
            <Button variant="outline" onClick={() => setAgentOpen(true)}>
              <Bot /> Proposal Agent
            </Button>
            <Button variant="outline" onClick={onCopy}>
              <Copy /> 复制方案
            </Button>
            <Button variant="outline" onClick={() => window.print()}>
              <Printer /> 导出 PDF
            </Button>
            <Button onClick={onExport}>
              <Download /> 导出 HTML
            </Button>
          </div>
        }
      />
      <div className="proposal-layout">
        <nav className="proposal-nav" aria-label="方案目录">
          {p.sections.map((s, i) => (
            <a key={s.id} href={`#section-${s.id}`}>
              {String(i + 1).padStart(2, "0")}　{s.title}
            </a>
          ))}
        </nav>
        <article className="proposal-paper" id="proposal-paper">
          <header className="proposal-cover">
            <span className="pending-tag">客户执行方案 · 演示草稿</span>
            <h2>
              {p.project}
              <br />
              GEO 客户执行方案
            </h2>
            <p>
              {p.profile.company} · 已确认预算 {formatYuan(p.quote.subtotal)}
            </p>
          </header>
          {p.sections.map((s, i) => (
            <section className="proposal-section" id={`section-${s.id}`} key={s.id}>
              <h3>
                <span>{String(i + 1).padStart(2, "0")}</span>
                {s.title}
              </h3>
              {s.blocks.map((b, j) => (
                <BlockView b={b} key={j} />
              ))}
            </section>
          ))}
        </article>
      </div>
      {agentOpen && (
        <AgentRunDialog
          kind="proposal"
          onClose={() => setAgentOpen(false)}
          summary={`演示结果：已从共享数据组织 ${p.sections.length} 个方案章节。内容由固定模板与规则生成，未调用 AI 模型。`}
        />
      )}
    </>
  );
}
