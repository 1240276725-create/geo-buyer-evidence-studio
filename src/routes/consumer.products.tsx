import { createFileRoute } from "@tanstack/react-router";
import { Check, X } from "lucide-react";

import { NextStep, PageHeading } from "@/components/workspace/headings";
import { CONSUMER_FEATURES } from "@/lib/consumer-data";
import { useConsumer } from "@/lib/consumer-store";

export const Route = createFileRoute("/consumer/products")({
  head: () => ({ meta: [{ title: "产品研究 · AI Consumer Intelligence" }, { name: "description", content: "消费决策研究：按购买需求对比候选产品的演示参数、功能与价格。" }, { property: "og:title", content: "产品研究 · AI Consumer Intelligence" }, { property: "og:description", content: "消费决策研究：按购买需求对比候选产品的演示参数、功能与价格。" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ProductsPage,
});

function ProductsPage() {
  const { needs, products } = useConsumer();
  return (
    <>
      <PageHeading label="02 · PRODUCT RESEARCH" title="产品研究" description={`按「${needs.category}」的需求对比候选产品的功能、性能与价格。产品与参数均为演示数据，未进行真实搜索。`} />
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="p-3">对比项</th>
              {products.map((p) => <th key={p.id} className="p-3">{p.name}<div className="text-xs font-normal">{p.brand}</div></th>)}
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-border">
              <td className="p-3">价格</td>
              {products.map((p) => <td key={p.id} className="p-3">{p.price.toLocaleString("zh-CN")} 元 {p.price > needs.budget && <span className="text-destructive">（超预算）</span>}</td>)}
            </tr>
            <tr className="border-b border-border">
              <td className="p-3">性能评分（演示）</td>
              {products.map((p) => <td key={p.id} className="p-3">{p.performance}</td>)}
            </tr>
            {CONSUMER_FEATURES.map((f) => (
              <tr key={f} className="border-b border-border">
                <td className="p-3">{f}{needs.mustHave.includes(f) && <span className="ml-1 text-xs text-primary">必备</span>}</td>
                {products.map((p) => <td key={p.id} className="p-3">{p.features.includes(f) ? <Check size={16} className="text-primary" aria-label="具备" /> : <X size={16} className="text-muted-foreground" aria-label="不具备" />}</td>)}
              </tr>
            ))}
            <tr className="border-b border-border"><td className="p-3">优点</td>{products.map((p) => <td key={p.id} className="p-3">{p.pros}</td>)}</tr>
            <tr><td className="p-3">缺点</td>{products.map((p) => <td key={p.id} className="p-3">{p.cons}</td>)}</tr>
          </tbody>
        </table>
      </div>
      <NextStep to="/consumer/reviews" title="下一步：品牌与口碑分析" subtitle="查看品牌背景、评价与潜在风险" />
    </>
  );
}
