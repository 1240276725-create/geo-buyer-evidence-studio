import { ResearchStage } from "@/components/workspace/ResearchStage";
import { useDualLink as useDualLinkStage } from "@/lib/dual-link-store";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NextStep, PageHeading, SectionHeading } from "@/components/workspace/headings";
import { CONSUMER_FEATURES, type ConsumerNeeds } from "@/lib/consumer-data";
import { useConsumer } from "@/lib/consumer-store";
import { ConsumerLinkPanel } from "@/components/link/ConsumerLinkPanel";

export const Route = createFileRoute("/consumer/")({
  head: () => ({ meta: [{ title: "需求分析 · AI Consumer Intelligence" }, { name: "description", content: "消费决策研究：设定购买需求、预算和必备功能，形成独立的演示购买条件。" }, { property: "og:title", content: "需求分析 · AI Consumer Intelligence" }, { property: "og:description", content: "消费决策研究：设定购买需求、预算和必备功能，形成独立的演示购买条件。" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: StagePage,
});

const PRIORITIES: ConsumerNeeds["priority"][] = ["价格", "性能", "口碑"];

function NeedsPage() {
  const { needs, setNeeds, syncedNeeds } = useConsumer();
  const [custom, setCustom] = useState("");
  const options = [...new Set([...CONSUMER_FEATURES, ...needs.mustHave, ...(syncedNeeds?.mustHave ?? [])])];
  const addCustom = () => {
    const v = custom.trim();
    if (v && !needs.mustHave.includes(v)) setNeeds({ ...needs, mustHave: [...needs.mustHave, v] });
    setCustom("");
  };
  const changed = syncedNeeds && JSON.stringify(syncedNeeds) !== JSON.stringify(needs);
  const toggle = (f: string) =>
    setNeeds({ ...needs, mustHave: needs.mustHave.includes(f) ? needs.mustHave.filter((x) => x !== f) : [...needs.mustHave, f] });
  return (
    <>
      <PageHeading label="01 · NEEDS ANALYSIS" title="需求分析" description="描述购买需求、使用场景与预算，提取关键购买条件。后续产品研究和购买建议都读取这里的条件。" />
      <ConsumerLinkPanel />
      <section className="form-section">
        <div className="form-grid">
          <div>
            <label className="field-label" htmlFor="c-category">想买的产品</label>
            <Input id="c-category" value={needs.category} onChange={(e) => setNeeds({ ...needs, category: e.target.value })} />
          </div>
          <div>
            <label className="field-label" htmlFor="c-budget">预算（元）</label>
            <Input id="c-budget" type="number" min={0} value={needs.budget} onChange={(e) => setNeeds({ ...needs, budget: Math.max(0, Number(e.target.value) || 0) })} />
          </div>
          <div className="field-wide">
            <label className="field-label" htmlFor="c-scenario">使用场景</label>
            <Input id="c-scenario" value={needs.scenario} onChange={(e) => setNeeds({ ...needs, scenario: e.target.value })} />
          </div>
        </div>
        <SectionHeading title="核心要求" subtitle="勾选必须具备的功能" />
        <div className="flex flex-wrap gap-2">
          {options.map((f) => (
            <Button key={f} type="button" size="sm" variant={needs.mustHave.includes(f) ? "default" : "outline"} aria-pressed={needs.mustHave.includes(f)} onClick={() => toggle(f)}>{f}</Button>
          ))}
        </div>
        <form className="mt-3 flex max-w-md gap-2" onSubmit={(e) => { e.preventDefault(); addCustom(); }}>
          <Input aria-label="添加核心要求" placeholder="添加核心要求，如：抗风等级" value={custom} onChange={(e) => setCustom(e.target.value)} />
          <Button type="submit" variant="outline">添加</Button>
        </form>
        <SectionHeading title="最看重" />
        <div className="flex flex-wrap gap-2">
          {PRIORITIES.map((p) => (
            <Button key={p} type="button" size="sm" variant={needs.priority === p ? "default" : "outline"} aria-pressed={needs.priority === p} onClick={() => setNeeds({ ...needs, priority: p })}>{p}</Button>
          ))}
        </div>
      </section>
      <section className="mt-6 rounded-xl border border-border bg-card p-5">
        <SectionHeading title="已提取的关键购买条件" subtitle="后续研究指标、对比维度、口碑主题和购买建议均由这些条件生成" extra={changed ? <Button size="sm" variant="outline" onClick={() => setNeeds({ ...syncedNeeds, mustHave: [...syncedNeeds.mustHave] })}>恢复 B 端同步需求</Button> : undefined} />
        <ul className="space-y-1.5 text-sm leading-6">
          <li>品类：{needs.category || "待填写"}</li>
          <li>预算上限：{needs.budget.toLocaleString("zh-CN")} 元</li>
          <li>场景：{needs.scenario || "待填写"}</li>
          <li>必备功能：{needs.mustHave.length ? needs.mustHave.join("、") : "待补充"}</li>
          <li>决策优先：{needs.priority}</li>
        </ul>
      </section>
      <NextStep to="/consumer/products" title="下一步：产品研究" subtitle="按以上条件对比候选产品" />
    </>
  );
}

function StagePage() {
  const { brief } = useDualLinkStage();
  return (
    <>
      <ResearchStage stage="needs" />
      {brief && (
        <details className="mt-6">
          <summary className="cursor-pointer text-sm text-muted-foreground">B 端同步对象的手动研究工具（独立演示数据）</summary>
          <NeedsPage />
        </details>
      )}
    </>
  );
}
