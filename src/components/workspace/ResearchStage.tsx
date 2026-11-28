import { Link } from "@tanstack/react-router";
import { Fragment } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PageHeading, SectionHeading } from "@/components/workspace/headings";
import { useConsumer } from "@/lib/consumer-store";
import { useLanguage } from "@/lib/i18n";
import { buildResearchContext, decisionStage, needsStage, productStage, reputationStage } from "@/lib/research-context";
import type { Bi } from "@/lib/search-research";

export type Stage = "needs" | "products" | "reviews" | "decision";
const ORDER = ["/consumer/research", "/consumer", "/consumer/products", "/consumer/reviews", "/consumer/decision"] as const;
const IDX: Record<Stage, number> = { needs: 1, products: 2, reviews: 3, decision: 4 };

const TITLES: Record<Stage, Record<"b2b" | "b2c", Bi>> = {
  needs: { b2b: { zh: "需求分析：采购需求", en: "Demand Analysis: procurement" }, b2c: { zh: "需求分析：消费需求", en: "Demand Analysis: consumer" } },
  products: { b2b: { zh: "产品研究：工业产品与供应商", en: "Product Research: industrial products & suppliers" }, b2c: { zh: "产品研究：消费产品与型号", en: "Product Research: consumer products & models" } },
  reviews: { b2b: { zh: "品牌与口碑：供应商实力与信誉", en: "Brand & Reputation: supplier strength" }, b2c: { zh: "品牌与口碑：品牌知名度与用户口碑", en: "Brand & Reputation: awareness & reviews" } },
  decision: { b2b: { zh: "采购决策建议", en: "Procurement recommendations" }, b2c: { zh: "消费购买建议", en: "Purchase recommendations" } },
};

/** One C-side stage rendered from the shared research context. */
export function ResearchStage({ stage }: { stage: Stage }) {
  const { t, locale } = useLanguage();
  const L = (x: Bi) => (locale === "zh" ? x.zh : x.en);
  const { search } = useConsumer();
  const c = buildResearchContext(search);
  const mode = c.research_mode;
  const i = IDX[stage];
  const prev = ORDER[i - 1]!;
  const next = ORDER[i + 1];
  const noResults = !c.research_results.length;

  return (
    <>
      <PageHeading label={`0${i} · ${mode.toUpperCase()}`} title={L(TITLES[stage][mode])} description={t("演示数据 / Demo Data：基于第一步的研究模式、需求和模拟回答（Simulated Response）生成，不代表真实用户调研或实时 AI 监测。", "Demo Data derived from step one's mode, need and simulated responses; not real user research or live AI monitoring.")} />
      <div className="mb-6 rounded-lg border border-primary/40 bg-primary/5 px-4 py-3 text-sm" aria-label={t("当前研究任务", "Current research task")}>
        <strong>{mode === "b2b" ? t("模式 A：B2B 采购研究", "Mode A: B2B Buyer Research") : t("模式 B：B2C 消费研究", "Mode B: B2C Consumer Research")}</strong>
        <span className="text-muted-foreground"> · {L(c.user_type)} · {t("平台", "Platforms")}：{c.selected_ai_platforms.join("、") || t("未选择", "None")}</span>
        <p className="mt-1 wrap-break-word">{t("研究需求", "Research need")}：{c.research_query}</p>
        {noResults && <p className="mt-1 text-destructive">{t("第一步尚未运行任何问题，部分结果待补充。", "No questions run in step one yet; some results are pending.")} <Link className="underline" to="/consumer/research">{t("返回第一步", "Back to step one")}</Link></p>}
      </div>

      {stage === "needs" && (
        <section className="form-section">
          <SectionHeading title={t("研究上下文", "Research context")} />
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[12rem_minmax(0,1fr)]">
            {needsStage(c).map((r) => (<Fragment key={r.label.zh}><dt className="text-muted-foreground">{L(r.label)}</dt><dd className="min-w-0 wrap-break-word">{L(r.value)}</dd></Fragment>))}
          </dl>
        </section>
      )}

      {stage === "products" && (
        <section className="form-section">
          <SectionHeading title={mode === "b2b" ? t("供应商及竞品比较", "Supplier & competitor comparison") : t("产品与型号比较", "Product & model comparison")} subtitle={t("依据需求分析：", "Based on needs: ") + L(c.product_category) + " · " + L(c.budget)} />
          <div className="table-wrap overflow-x-auto"><table className="w-full text-sm">
            <thead><tr><th className="text-left">{mode === "b2b" ? t("供应商", "Supplier") : t("品牌", "Brand")}</th><th className="text-left">{mode === "b2b" ? t("产品", "Product") : t("型号系列", "Model series")}</th><th className="text-left">{mode === "b2b" ? t("技术性能（来自回答）", "Technical traits (answers)") : t("功能 / 性能（来自回答）", "Features (answers)")}</th>{mode === "b2c" && <th className="text-left">{t("价格", "Price")}</th>}<th>{t("提及 / 推荐", "Mentioned / rec.")}</th></tr></thead>
            <tbody>{productStage(c).map((p) => <tr key={p.brand}><td>{p.brand}</td><td>{L(p.product)}</td><td>{p.traits.map(L).join("；") || t("待补充", "To be added")}</td>{mode === "b2c" && <td>{L(p.price)}</td>}<td className="text-center">{p.mentioned} / {p.recommended}</td></tr>)}</tbody>
          </table></div>
        </section>
      )}

      {stage === "reviews" && (
        <section className="form-section space-y-3">
          <SectionHeading title={t("基于产品研究识别出的品牌", "Brands identified in product research")} />
          {reputationStage(c).map((r) => (
            <article key={r.brand} className="rounded-lg border border-border p-4 text-sm">
              <strong>{r.brand}</strong> <span className="text-muted-foreground">· {L(r.product)}</span>
              <p className="mt-1">{t("模拟回答中提及", "Mentioned")} {r.mentioned} · {t("推荐", "recommended")} {r.recommended} · {t("引用", "cited")} {r.cited}</p>
              <p className="mt-1">{t("回答中的评价", "Answer remarks")}：{r.traits.map(L).join("；") || t("待补充", "To be added")}</p>
              <p className="mt-1 text-muted-foreground">{r.dims.map(L).join(" · ")}：{t("待补充证据", "evidence pending")} · <a className="underline" href={r.source} target="_blank" rel="noreferrer">{t("官网（待核验）", "Website (to verify)")}</a></p>
            </article>
          ))}
        </section>
      )}

      {stage === "decision" && (() => {
        const d = decisionStage(c);
        return (
          <section className="form-section">
            <SectionHeading title={mode === "b2b" ? t("供应商筛选建议", "Supplier shortlist") : t("产品推荐与品牌比较", "Recommendations & brand comparison")} subtitle={t("固定演示规则：推荐×2 + 提及 + 引用", "Fixed demo rule: recommended×2 + mentioned + cited")} />
            {d.ready && d.top ? (
              <>
                <ol className="list-decimal space-y-1 pl-5 text-sm">{d.ranked.map((r) => <li key={r.brand}>{r.brand}（{L(r.product)}）— {t("得分", "score")} {r.score}；{r.traits.map(L).join("；") || t("理由待补充", "reasons pending")}</li>)}</ol>
                <p className="mt-3 text-sm"><strong>{mode === "b2b" ? t("采购决策建议", "Procurement advice") : t("购买建议", "Purchase advice")}：</strong>{mode === "b2b" ? t(`优先将 ${d.top.brand} 纳入询价短名单，并要求所有供应商提供规格书、工程计算和交付周期。`, `Shortlist ${d.top.brand} first and request spec sheets, engineering calcs and lead times from all suppliers.`) : t(`可优先了解 ${d.top.brand}，预算 ${L(d.budget)}，下单前核验价格与型号。`, `Consider ${d.top.brand} first within ${L(d.budget)}; verify price and model before buying.`)}</p>
              </>
            ) : <p className="text-sm text-muted-foreground">{t("数据待补充，暂不生成建议。请先在第一步运行研究问题。", "Data pending; no recommendation yet. Run questions in step one first.")}</p>}
            <p className="mt-3 text-sm">{mode === "b2b" ? t("采购评估维度", "Evaluation dimensions") : t("比较维度", "Comparison dimensions")}：{d.dims.map(L).join("、")}</p>
            <ul className="mt-2 list-disc pl-5 text-sm text-muted-foreground">{d.risks.map((r) => <li key={r.zh}>{t("风险提示：", "Risk: ")}{L(r)}</li>)}</ul>
          </section>
        );
      })()}

      <div className="mt-6 flex justify-between gap-2 no-print">
        <Button variant="outline" asChild><Link to={prev}><ChevronLeft />{t("上一步", "Previous")}</Link></Button>
        {next && <Button asChild><Link to={next}>{t("下一步", "Next")}<ChevronRight /></Link></Button>}
      </div>
    </>
  );
}
