import { createFileRoute } from "@tanstack/react-router";

import { Input } from "@/components/ui/input";
import { NextStep, PageHeading } from "@/components/workspace/headings";
import { useConsumer } from "@/lib/consumer-store";

export const Route = createFileRoute("/consumer/reviews")({
  head: () => ({ meta: [{ title: "品牌与口碑分析 · AI Consumer Intelligence" }, { name: "description", content: "消费决策研究：评估候选产品的演示品牌背景、口碑评分和风险。" }, { property: "og:title", content: "品牌与口碑分析 · AI Consumer Intelligence" }, { property: "og:description", content: "消费决策研究：评估候选产品的演示品牌背景、口碑评分和风险。" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ReviewsPage,
});

function ReviewsPage() {
  const { products, reviews, setReviews } = useConsumer();
  return (
    <>
      <PageHeading label="03 · BRAND & REVIEW" title="品牌与口碑分析" description="汇总品牌背景、用户评价与常见问题。评分与评价均为演示样例，可手动修改评分观察购买建议变化。" />
      <div className="grid gap-4 md:grid-cols-3">
        {products.map((p) => {
          const r = reviews.find((x) => x.productId === p.id);
          if (!r) return null;
          return (
            <article key={p.id} className="rounded-xl border border-border bg-card p-5 text-sm leading-6">
              <h2 className="font-semibold">{p.name}</h2>
              <p className="text-muted-foreground">{r.brandBackground}</p>
              <label className="field-label mt-3 block" htmlFor={`rating-${p.id}`}>口碑评分（0–5，演示）</label>
              <Input id={`rating-${p.id}`} type="number" step={0.1} min={0} max={5} value={r.rating}
                onChange={(e) => setReviews(reviews.map((x) => x.productId === p.id ? { ...x, rating: Math.min(5, Math.max(0, Number(e.target.value) || 0)) } : x))} />
              <p className="mt-3"><strong>好评集中：</strong>{r.positive}</p>
              <p><strong>常见问题：</strong>{r.issues}</p>
              <p><strong>潜在风险：</strong><span className={r.risk === "高" ? "text-destructive" : undefined}>{r.risk}</span></p>
            </article>
          );
        })}
      </div>
      <NextStep to="/consumer/decision" title="下一步：购买决策建议" subtitle="综合需求、性能、价格与口碑给出建议" />
    </>
  );
}
