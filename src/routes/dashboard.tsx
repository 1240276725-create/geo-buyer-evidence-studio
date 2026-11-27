import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BarChart3, Bot, FileText, Users, Wallet } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { AgentRunDialog } from "@/components/workspace/AgentRunDialog";
import { PageHeading, SectionHeading } from "@/components/workspace/headings";
import { buildResearchClaims, calcQuote, claimVerification, diagnose, formatRate, formatYuan } from "@/lib/geo-calc";
import { EVIDENCE_STATUS_META } from "@/lib/geo-data";
import { useWorkspace } from "@/lib/workspace-store";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "项目总览 · AI Brand Intelligence Studio" },
      { name: "description", content: "查看当前研究项目在诊断、调研、报价与方案四个模块中的进度与关键结果。" },
      { property: "og:title", content: "项目总览 · AI Brand Intelligence Studio" },
      { property: "og:description", content: "汇总品牌诊断、证据核验、服务报价与客户方案结果。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const { project, profile, monitoring, evidence, config } = useWorkspace();
  const [agentOpen, setAgentOpen] = useState(false);
  const diag = diagnose(monitoring);
  const claims = buildResearchClaims(diag);
  const quote = calcQuote(config);
  const statuses = claims.map((c) => claimVerification(c.id, evidence));
  const gaps = evidence.filter((e) => e.type === "gap").length;
  const o = diag.overall;

  const modules = [
    { to: "/diagnosis" as const, step: "01", icon: BarChart3, name: "数据诊断", result: `本品牌提及率 ${formatRate(o.brandRate)} · ${profile.competitorName} ${formatRate(o.competitorRate)}`, out: `输出 ${claims.length} 个待核验命题` },
    { to: "/research" as const, step: "02", icon: Users, name: "买家调研", result: `${evidence.length - gaps} 条证据 · ${gaps} 个缺口`, out: `${statuses.filter((s) => s === "supported").length} / ${claims.length} 个命题已支持` },
    { to: "/quotation" as const, step: "03", icon: Wallet, name: "服务报价", result: `已选 ${quote.lines.length} 项服务`, out: `已确认小计 ${formatYuan(quote.subtotal)}` },
    { to: "/proposal" as const, step: "04", icon: FileText, name: "客户方案", result: "10 个章节自动生成", out: "可复制、导出 HTML 与 PDF" },
  ];

  return (
    <>
      <PageHeading
        label="OVERVIEW"
        title="项目总览"
        description={`${project} · ${profile.company}。四个模块共用同一份数据，前一步的结果自动传给下一步。`}
        action={
          <Button onClick={() => setAgentOpen(true)}>
            <Bot /> Research Orchestrator
          </Button>
        }
      />
      <div className="demo-disclaimer">演示工作空间：所有指标、回答样本、价格与 Agent 执行过程均为模拟数据，未进行真实搜索或真实市场验证。</div>

      <div className="metric-grid">
        {[
          { label: "整体品牌提及率", value: formatRate(o.brandRate), note: `竞品 ${formatRate(o.competitorRate)}` },
          { label: "整体推荐率", value: formatRate(o.brandRecommendRate), note: `竞品 ${formatRate(o.competitorRecommendRate)}` },
          { label: "命题核验", value: `${statuses.filter((s) => s === "supported").length}/${claims.length}`, note: "已支持 / 全部命题" },
          { label: "已确认小计", value: formatYuan(quote.subtotal), note: `PR ${config.pr}` },
        ].map((m) => (
          <article className="metric" key={m.label}>
            <div className="metric-label">{m.label}</div>
            <div className="metric-value">{m.value}</div>
            <div className="metric-bottom">
              <span className="metric-dot" />
              {m.note}
            </div>
          </article>
        ))}
      </div>

      <SectionHeading title="业务闭环" subtitle="诊断 → 调研 → 报价 → 方案" />
      <div className="pipeline">
        {modules.map((m) => (
          <Link to={m.to} className="pipeline-card" key={m.to}>
            <span className="pipeline-step">{m.step}</span>
            <m.icon size={20} />
            <strong>{m.name}</strong>
            <span>{m.result}</span>
            <span className="pipeline-out">{m.out}</span>
            <ArrowRight size={16} className="pipeline-arrow" />
          </Link>
        ))}
      </div>

      <SectionHeading title="命题核验状态" subtitle="来自买家调研" />
      <div className="panel">
        <ul className="claim-status-list">
          {claims.map((c, i) => (
            <li key={c.id}>
              <span>{c.title}</span>
              <span className={`status-badge ${statuses[i] ?? "unverified"}`}>{EVIDENCE_STATUS_META[statuses[i] ?? "unverified"].label}</span>
            </li>
          ))}
        </ul>
      </div>

      {agentOpen && (
        <AgentRunDialog
          kind="orchestrator"
          onClose={() => setAgentOpen(false)}
          summary={`演示结果：已按 诊断 → 调研 → 报价 → 方案 顺序调度三个专业 Agent，汇总 ${claims.length} 个命题与 ${formatYuan(quote.subtotal)} 已确认小计。`}
        />
      )}
    </>
  );
}
