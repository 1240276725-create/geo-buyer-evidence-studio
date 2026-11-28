import { ResearchStage } from "@/components/workspace/ResearchStage";
import { useDualLink as useDualLinkStage } from "@/lib/dual-link-store";
import { createFileRoute } from "@tanstack/react-router";
import { Check, CircleHelp, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { NextStep, PageHeading, SectionHeading } from "@/components/workspace/headings";
import { featureState, marketPresence, PENDING, researchMetrics, scoreProducts } from "@/lib/consumer-calc";
import type { ConsumerProduct } from "@/lib/consumer-data";
import { useConsumer } from "@/lib/consumer-store";
import { useDualLink } from "@/lib/dual-link-store";

export const Route = createFileRoute("/consumer/products")({
  head: () => ({ meta: [{ title: "产品研究 · AI Consumer Intelligence" }, { name: "description", content: "消费决策研究：按同步需求生成研究指标，对比本品牌与竞品。" }, { property: "og:title", content: "产品研究 · AI Consumer Intelligence" }, { property: "og:description", content: "消费决策研究：按同步需求生成研究指标，对比本品牌与竞品。" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: StagePage,
});

const num = (v: string) => (v.trim() === "" ? null : Math.max(0, Number(v) || 0));

function ProductsPage() {
  const { needs, products, setProducts, reviews } = useConsumer();
  const { brief } = useDualLink();
  const metrics = researchMetrics(needs);
  const linked = products.some((p) => p.featureStatus);
  const scores = scoreProducts(needs, products, reviews);
  const update = (id: string, patch: Partial<ConsumerProduct>) => setProducts(products.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  const cycle = (p: ConsumerProduct, f: string) => {
    const s = featureState(p, f);
    const next = { ...(p.featureStatus ?? {}) };
    if (s === "unknown") next[f] = "yes"; else if (s === "yes") next[f] = "no"; else delete next[f];
    update(p.id, { featureStatus: next });
  };
  const brand = products.find((p) => p.role === "brand");

  const cell = (p: ConsumerProduct, m: (typeof metrics)[number]) => {
    if (m.kind === "price")
      return linked ? (
        <Input aria-label={`${p.brand} 价格`} type="number" min={0} placeholder={PENDING} value={p.price ?? ""} onChange={(e) => update(p.id, { price: num(e.target.value) })} />
      ) : p.price === null ? PENDING : <>{p.price.toLocaleString("zh-CN")} 元 {p.price > needs.budget && <span className="text-destructive">（超预算）</span>}</>;
    if (m.kind === "performance")
      return linked ? <Input aria-label={`${p.brand} 性能`} type="number" min={0} max={100} placeholder={PENDING} value={p.performance ?? ""} onChange={(e) => update(p.id, { performance: num(e.target.value) === null ? null : Math.min(100, num(e.target.value)!) })} /> : p.performance ?? PENDING;
    if (m.kind === "requirement") {
      const f = m.label;
      const s = featureState(p, f);
      const icon = s === "yes" ? <Check size={16} className="text-primary" aria-label="具备" /> : s === "no" ? <X size={16} className="text-muted-foreground" aria-label="不具备" /> : <span className="inline-flex items-center gap-1 text-muted-foreground"><CircleHelp size={14} />{PENDING}</span>;
      return linked ? <button type="button" className="rounded px-1" aria-label={`${p.brand} ${f}：切换`} onClick={() => cycle(p, f)}>{icon}</button> : icon;
    }
    if (m.kind === "reputation") {
      const r = reviews.find((x) => x.productId === p.id);
      return r?.rating ?? PENDING;
    }
    return marketPresence(brief, p);
  };

  return (
    <>
      <PageHeading label="02 · PRODUCT RESEARCH" title="产品研究" description={`围绕「${needs.category}」，按「${needs.priority}优先」生成研究指标并对比${linked ? "本品牌与 B 端竞品" : "候选产品"}。数据为演示或人工补充，未进行真实搜索。`} />
      <section className="mb-5 rounded-xl border border-border bg-card p-5 text-sm leading-6">
        <SectionHeading title="本次研究任务" subtitle="由同步需求自动生成；修改需求页的核心要求或最看重因素后自动更新" />
        <ul className="list-disc pl-5">
          <li>研究对象：{products.map((p) => p.brand + (p.role === "brand" ? "（本品牌）" : p.role ? "（竞品）" : "")).join("、") || PENDING}</li>
          <li>使用场景：{needs.scenario || PENDING}</li>
          <li>研究指标（按权重排序）：{metrics.map((m) => `${m.label}${m.weight ? ` ${Math.round(m.weight * 100)}%` : ""}`).join("、")}</li>
          {!needs.mustHave.length && <li className="text-destructive">核心要求待补充：请在需求分析中添加，才能生成对应对比指标。</li>}
        </ul>
      </section>
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="p-3">研究指标</th>
              {products.map((p) => <th key={p.id} className="p-3">{p.name}<div className="text-xs font-normal">{p.brand}{p.role === "brand" ? " · 本品牌" : p.role ? " · 竞品" : ""}</div></th>)}
            </tr>
          </thead>
          <tbody>
            {metrics.map((m) => (
              <tr key={m.key} className="border-b border-border">
                <td className="p-3">{m.label}{m.kind === "requirement" && <span className="ml-1 text-xs text-primary">必备</span>}</td>
                {products.map((p) => <td key={p.id} className="p-3">{cell(p, m)}</td>)}
              </tr>
            ))}
            {!linked && <>
              <tr className="border-b border-border"><td className="p-3">优点</td>{products.map((p) => <td key={p.id} className="p-3">{p.pros || PENDING}</td>)}</tr>
              <tr><td className="p-3">缺点</td>{products.map((p) => <td key={p.id} className="p-3">{p.cons || PENDING}</td>)}</tr>
            </>}
          </tbody>
        </table>
      </div>
      {linked && brand && (
        <section className="mt-5 rounded-xl border border-border bg-card p-5 text-sm leading-6">
          <SectionHeading title="竞品分析" subtitle={`本品牌「${brand.brand}」与各竞品在核心要求、性能、价格、市场表现上的差异`} />
          <ul className="list-disc pl-5">
            {products.filter((p) => p.role === "competitor").map((c) => {
              const sb = scores.find((s) => s.product.id === brand.id)!;
              const sc = scores.find((s) => s.product.id === c.id)!;
              const reqDiff = needs.mustHave.filter((f) => featureState(brand, f) !== "unknown" && featureState(c, f) !== "unknown" && featureState(brand, f) !== featureState(c, f));
              return (
                <li key={c.id}>
                  <strong>{c.brand}</strong>：核心要求差异 {needs.mustHave.length ? (reqDiff.length ? reqDiff.map((f) => `${f}（${featureState(brand, f) === "yes" ? "本品牌具备" : "竞品具备"}）`).join("、") : sb.unknown.length || sc.unknown.length ? PENDING : "无") : PENDING}；
                  性能 {brand.performance !== null && c.performance !== null ? `${brand.performance - c.performance >= 0 ? "+" : ""}${brand.performance - c.performance}` : PENDING}；
                  价格 {brand.price !== null && c.price !== null ? `${brand.price - c.price >= 0 ? "+" : ""}${(brand.price - c.price).toLocaleString("zh-CN")} 元` : PENDING}；
                  市场表现 本品牌 {marketPresence(brief, brand)} / 竞品 {marketPresence(brief, c)}
                </li>
              );
            })}
            {!products.some((p) => p.role === "competitor") && <li>B 端未录入竞品：{PENDING}</li>}
          </ul>
        </section>
      )}
      <NextStep to="/consumer/reviews" title="下一步：品牌与口碑分析" subtitle="围绕核心要求与使用场景分析评价" />
    </>
  );
}

function StagePage() {
  const { brief } = useDualLinkStage();
  return (
    <>
      <ResearchStage stage="products" />
      {brief && (
        <details className="mt-6">
          <summary className="cursor-pointer text-sm text-muted-foreground">B 端同步对象的手动研究工具（独立演示数据）</summary>
          <ProductsPage />
        </details>
      )}
    </>
  );
}
