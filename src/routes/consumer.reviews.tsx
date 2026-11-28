import { ResearchStage } from "@/components/workspace/ResearchStage";
import { useDualLink as useDualLinkStage } from "@/lib/dual-link-store";
import { createFileRoute } from "@tanstack/react-router";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NextStep, PageHeading, SectionHeading } from "@/components/workspace/headings";
import { PENDING, reviewTopics } from "@/lib/consumer-calc";
import type { ReviewSummary } from "@/lib/consumer-data";
import { useConsumer } from "@/lib/consumer-store";

export const Route = createFileRoute("/consumer/reviews")({
  head: () => ({ meta: [{ title: "品牌与口碑分析 · AI Consumer Intelligence" }, { name: "description", content: "消费决策研究：围绕核心要求与使用场景分析本品牌及竞品口碑。" }, { property: "og:title", content: "品牌与口碑分析 · AI Consumer Intelligence" }, { property: "og:description", content: "消费决策研究：围绕核心要求与使用场景分析本品牌及竞品口碑。" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: StagePage,
});

const FIELDS: Array<[keyof ReviewSummary, string]> = [["positive", "正面反馈"], ["issues", "负面反馈"], ["focus", "用户关注点"], ["controversy", "主要争议"]];

function ReviewsPage() {
  const { needs, products, reviews, setReviews } = useConsumer();
  const topics = reviewTopics(needs);
  const linked = products.some((p) => p.featureStatus);
  const set = (id: string, patch: Partial<ReviewSummary>) => setReviews(reviews.map((x) => (x.productId === id ? { ...x, ...patch } : x)));
  return (
    <>
      <PageHeading label="03 · BRAND & REVIEW" title="品牌与口碑分析" description="口碑研究主题随核心要求、使用场景和最看重因素生成。评价为演示样例或人工补充，未抓取真实评论。" />
      <section className="mb-5 rounded-xl border border-border bg-card p-5 text-sm leading-6">
        <SectionHeading title="口碑研究主题" subtitle={`「${needs.priority}优先」主题排在最前`} />
        <ol className="list-decimal pl-5">{topics.map((t) => <li key={t}>{t}</li>)}</ol>
      </section>
      <div className="grid gap-4 md:grid-cols-3">
        {products.map((p) => {
          const r = reviews.find((x) => x.productId === p.id);
          if (!r) return null;
          return (
            <article key={p.id} className="rounded-xl border border-border bg-card p-5 text-sm leading-6">
              <h2 className="font-semibold">{p.name}</h2>
              <p className="text-muted-foreground">{r.brandBackground || (p.role === "brand" ? "本品牌（来自 B 端）" : p.role ? "竞品（来自 B 端）" : PENDING)}</p>
              <label className="field-label mt-3 block" htmlFor={`rating-${p.id}`}>口碑评分（0–5，演示）</label>
              <Input id={`rating-${p.id}`} type="number" step={0.1} min={0} max={5} placeholder={PENDING} value={r.rating ?? ""}
                onChange={(e) => set(p.id, { rating: e.target.value.trim() === "" ? null : Math.min(5, Math.max(0, Number(e.target.value) || 0)) })} />
              {linked
                ? FIELDS.map(([k, label]) => (
                    <div key={k} className="mt-3">
                      <label className="field-label block" htmlFor={`${k}-${p.id}`}>{label}</label>
                      <Textarea id={`${k}-${p.id}`} placeholder={PENDING} value={(r[k] as string | undefined) ?? ""} onChange={(e) => set(p.id, { [k]: e.target.value })} />
                    </div>
                  ))
                : <>
                    <p className="mt-3"><strong>好评集中：</strong>{r.positive || PENDING}</p>
                    <p><strong>常见问题：</strong>{r.issues || PENDING}</p>
                  </>}
              <p className="mt-2"><strong>潜在风险：</strong><span className={r.risk === "高" ? "text-destructive" : undefined}>{linked && r.rating === null ? PENDING : r.risk}</span></p>
            </article>
          );
        })}
      </div>
      <NextStep to="/consumer/decision" title="下一步：购买决策建议" subtitle="综合需求、性能、价格与口碑给出建议" />
    </>
  );
}

function StagePage() {
  const { brief } = useDualLinkStage();
  return (
    <>
      <ResearchStage stage="reviews" />
      {brief && (
        <details className="mt-6">
          <summary className="cursor-pointer text-sm text-muted-foreground">B 端同步对象的手动研究工具（独立演示数据）</summary>
          <ReviewsPage />
        </details>
      )}
    </>
  );
}
