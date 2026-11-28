import { createFileRoute } from "@tanstack/react-router";

import { PageHeading } from "@/components/workspace/headings";
import { scoreProducts } from "@/lib/consumer-calc";
import { useConsumer } from "@/lib/consumer-store";

export const Route = createFileRoute("/consumer/decision")({
  head: () => ({ meta: [{ title: "购买决策建议 · AI Consumer Intelligence" }, { name: "description", content: "消费决策研究：基于需求、价格、性能与口碑确定性计算演示购买建议。" }, { property: "og:title", content: "购买决策建议 · AI Consumer Intelligence" }, { property: "og:description", content: "消费决策研究：基于需求、价格、性能与口碑确定性计算演示购买建议。" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: DecisionPage,
});

function DecisionPage() {
  const { needs, products, reviews } = useConsumer();
  const ranked = scoreProducts(needs, products, reviews);
  const best = ranked[0];
  return (
    <>
      <PageHeading label="04 · PURCHASE RECOMMENDATION" title="购买决策建议" description={`按「${needs.priority}优先」加权综合需求匹配、性能、价格与口碑。评分为固定规则计算的演示结果，不构成真实购买建议。`} />
      {best && (
        <section className="rounded-xl border border-primary bg-card p-5 text-sm leading-6">
          <div className="eyebrow">推荐首选</div>
          <h2 className="text-lg font-semibold">{best.product.name} · 综合 {best.total} 分</h2>
          <p>推荐理由：需求匹配 {best.needMatch}%，{best.withinBudget ? "价格在预算内" : "价格超出预算"}，性能 {best.product.performance} 分，口碑 {best.reviewScore} 分。优势：{best.product.pros}。</p>
          {best.missing.length > 0 && <p className="text-destructive">注意：缺少必备功能 {best.missing.join("、")}</p>}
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
                <td className="p-3">{i + 1}</td><td className="p-3">{s.product.name}</td><td className="p-3">{s.needMatch}%</td><td className="p-3">{s.product.performance}</td><td className="p-3">{s.priceScore}</td><td className="p-3">{s.reviewScore}</td><td className="p-3 font-semibold">{s.total}</td>
                <td className="p-3">{s.withinBudget ? (s.missing.length ? "预算有限、对缺失功能不敏感的用户" : "符合当前全部条件的用户") : "预算更宽裕、追求极致体验的用户"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
