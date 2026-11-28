import { ResearchStage } from "@/components/workspace/ResearchStage";
import { useDualLink as useDualLinkStage } from "@/lib/dual-link-store";
import { createFileRoute } from "@tanstack/react-router";

import { PageHeading } from "@/components/workspace/headings";
import { PENDING, scoreProducts, type ProductScore } from "@/lib/consumer-calc";
import { useConsumer } from "@/lib/consumer-store";

export const Route = createFileRoute("/consumer/decision")({
  head: () => ({ meta: [{ title: "购买决策建议 · AI Consumer Intelligence" }, { name: "description", content: "消费决策研究：按最看重因素加权需求、价格、性能与口碑，确定性计算演示购买建议。" }, { property: "og:title", content: "购买决策建议 · AI Consumer Intelligence" }, { property: "og:description", content: "消费决策研究：按最看重因素加权需求、价格、性能与口碑，确定性计算演示购买建议。" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: StagePage,
});

const v = (x: number | null, suffix = "") => (x === null ? PENDING : `${x}${suffix}`);

function reason(s: ProductScore, priority: string, budget: number) {
  const price = s.withinBudget === null ? `价格${PENDING}` : s.withinBudget ? `价格在 ${budget.toLocaleString("zh-CN")} 元预算内` : "价格超出预算";
  const perf = `性能 ${v(s.product.performance, " 分")}`;
  const rep = `口碑 ${v(s.reviewScore, " 分")}`;
  const need = `需求匹配 ${v(s.needMatch, "%")}`;
  const order = priority === "价格" ? [price, need, perf, rep] : priority === "口碑" ? [rep, need, perf, price] : [perf, need, price, rep];
  return order.join("，");
}

function DecisionPage() {
  const { needs, products, reviews } = useConsumer();
  const ranked = scoreProducts(needs, products, reviews);
  const best = ranked[0];
  return (
    <>
      <PageHeading label="04 · PURCHASE RECOMMENDATION" title="购买决策建议" description={`按「${needs.priority}优先」加权综合需求匹配、性能、价格与口碑；待补充的维度不计分。评分为固定规则计算的演示结果，不构成真实购买建议。`} />
      {best && best.total !== null ? (
        <section className="rounded-xl border border-primary bg-card p-5 text-sm leading-6">
          <div className="eyebrow">推荐首选</div>
          <h2 className="text-lg font-semibold">{best.product.name} · 综合 {best.total} 分</h2>
          <p>推荐理由（{needs.priority}优先）：{reason(best, needs.priority, needs.budget)}。{best.product.pros && `优势：${best.product.pros}。`}</p>
          {best.missing.length > 0 && <p className="text-destructive">注意：缺少必备要求 {best.missing.join("、")}</p>}
          {best.pending.length > 0 && <p className="text-muted-foreground">待补充维度：{best.pending.join("、")}{best.unknown.length ? `；未核实要求：${best.unknown.join("、")}` : ""}</p>}
        </section>
      ) : (
        <section className="rounded-xl border border-border bg-card p-5 text-sm leading-6" role="status">
          <div className="eyebrow">推荐首选</div>
          <p>数据待补充：请在产品研究中补充价格、性能或核心要求，并在口碑分析中补充评分后生成建议。不编造研究结果。</p>
        </section>
      )}
      <div className="mt-5 overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-[640px] text-sm">
          <thead><tr className="border-b border-border text-left text-muted-foreground">
            <th className="p-3">排名</th><th className="p-3">产品</th><th className="p-3">需求匹配</th><th className="p-3">性能</th><th className="p-3">价格分</th><th className="p-3">口碑分</th><th className="p-3">综合</th><th className="p-3">适合人群</th>
          </tr></thead>
          <tbody>
            {ranked.map((s, i) => (
              <tr key={s.product.id} className="border-b border-border last:border-0">
                <td className="p-3">{s.total === null ? "—" : i + 1}</td><td className="p-3">{s.product.name}</td><td className="p-3">{v(s.needMatch, "%")}</td><td className="p-3">{v(s.product.performance)}</td><td className="p-3">{v(s.priceScore)}</td><td className="p-3">{v(s.reviewScore)}</td><td className="p-3 font-semibold">{v(s.total)}</td>
                <td className="p-3">{s.total === null ? PENDING : s.withinBudget === false ? "预算更宽裕、追求极致体验的用户" : s.missing.length ? "预算有限、对缺失要求不敏感的用户" : "符合当前已核实条件的用户"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function StagePage() {
  const { brief } = useDualLinkStage();
  return (
    <>
      <ResearchStage stage="decision" />
      {brief && (
        <details className="mt-6">
          <summary className="cursor-pointer text-sm text-muted-foreground">B 端同步对象的手动研究工具（独立演示数据）</summary>
          <DecisionPage />
        </details>
      )}
    </>
  );
}
