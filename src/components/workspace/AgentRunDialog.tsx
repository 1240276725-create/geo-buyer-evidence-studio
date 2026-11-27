import { Bot, Check, Circle, LoaderCircle, Play, X } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

export type AgentKind = "orchestrator" | "diagnosis" | "research" | "quotation" | "proposal";

const AGENTS: Record<AgentKind, { name: string; role: string; steps: Array<{ title: string; tool: string }> }> = {
  orchestrator: {
    name: "Research Orchestrator",
    role: "主控 Agent · 模拟任务编排",
    steps: [
      { title: "理解研究目标并检查企业资料", tool: "读取本地项目状态" },
      { title: "拆解诊断、研究、报价和方案任务", tool: "确定性任务模板" },
      { title: "检查四个模块的数据传递", tool: "读取共享工作空间" },
      { title: "汇总执行状态与待处理事项", tool: "本地结果汇总" },
    ],
  },
  diagnosis: {
    name: "Diagnosis Agent",
    role: "品牌诊断 Agent · 模拟执行",
    steps: [
      { title: "读取测试问题与监测样本", tool: "本地演示数据" },
      { title: "识别品牌提及、推荐和引用", tool: "预置识别结果" },
      { title: "按统一分子分母计算指标", tool: "确定性计算规则" },
      { title: "生成诊断结论与待核验命题", tool: "规则模板" },
    ],
  },
  research: {
    name: "Buyer Research Agent",
    role: "买家研究 Agent · 模拟执行",
    steps: [
      { title: "读取诊断发现并生成待核验命题", tool: "本地命题规则" },
      { title: "整理已录入资料与证据摘录", tool: "读取本地证据库" },
      { title: "分类证据并匹配诊断命题", tool: "模拟证据匹配" },
      { title: "汇总支持、矛盾与证据缺口", tool: "确定性状态汇总" },
    ],
  },
  quotation: {
    name: "Proposal & Quotation Agent",
    role: "方案与报价 Agent · 模拟推荐",
    steps: [
      { title: "读取品牌差距与证据缺口", tool: "读取共享研究结果" },
      { title: "按规则匹配服务产品", tool: "本地推荐规则" },
      { title: "调用固定价格与数量规则", tool: "确定性报价引擎" },
      { title: "生成服务组合建议", tool: "本地结果汇总" },
    ],
  },
  proposal: {
    name: "Proposal & Quotation Agent",
    role: "方案与报价 Agent · 模拟生成",
    steps: [
      { title: "读取诊断、证据核验与报价", tool: "读取共享工作空间" },
      { title: "组织目标、策略与阶段计划", tool: "结构化方案模板" },
      { title: "同步交付成果和预算", tool: "确定性报价引擎" },
      { title: "形成可复制和导出的方案", tool: "本地文档生成" },
    ],
  },
};

export function AgentRunDialog({ kind, onClose, summary }: { kind: AgentKind; onClose: () => void; summary: string }) {
  const agent = AGENTS[kind];
  const [running, setRunning] = useState(false);
  const [current, setCurrent] = useState(-1);
  const complete = current >= agent.steps.length;

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => {
      const next = current + 1;
      setCurrent(next);
      if (next >= agent.steps.length) setRunning(false);
    }, 550);
    return () => window.clearTimeout(timer);
  }, [running, current, agent.steps.length]);

  const start = () => {
    setCurrent(0);
    setRunning(true);
  };

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="agent-modal" role="dialog" aria-modal="true" aria-labelledby="agent-title">
        <div className="agent-head">
          <span className="agent-icon"><Bot size={21} /></span>
          <div>
            <h2 id="agent-title">{agent.name}</h2>
            <p>{agent.role}</p>
          </div>
          <Button variant="ghost" size="icon" aria-label="关闭 AI 助手" onClick={onClose}><X /></Button>
        </div>
        <div className="demo-disclaimer">模拟执行过程：仅演示任务拆解与状态流转，未调用真实搜索、外部工具或 AI 模型。</div>
        <ol className="agent-steps">
          {agent.steps.map((step, index) => {
            const done = current > index;
            const active = running && current === index;
            return (
              <li key={step.title} className={done ? "is-done" : active ? "is-active" : ""}>
                <span className="agent-step-status">
                  {done ? <Check size={14} /> : active ? <LoaderCircle size={14} className="animate-spin" /> : <Circle size={14} />}
                </span>
                <div><strong>{step.title}</strong><span>{step.tool}</span></div>
                <small>{done ? "已完成" : active ? "执行中" : current === index && !running ? "待执行" : "等待"}</small>
              </li>
            );
          })}
        </ol>
        {complete && <div className="agent-result" role="status"><strong>模拟执行完成</strong><p>{summary}</p></div>}
        <div className="modal-actions">
          <Button variant="outline" onClick={onClose}>关闭</Button>
          <Button onClick={start} disabled={running}>
            <Play /> {complete ? "重新演示" : running ? "模拟执行中" : current === 0 ? "开始模拟执行" : "继续执行"}
          </Button>
        </div>
      </section>
    </div>
  );
}
