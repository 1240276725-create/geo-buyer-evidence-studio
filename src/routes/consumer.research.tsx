import { createFileRoute, Link } from "@tanstack/react-router";
import { Download, Undo2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeading, SectionHeading } from "@/components/workspace/headings";
import { useConsumer } from "@/lib/consumer-store";
import { useDualLink } from "@/lib/dual-link-store";
import { useLanguage } from "@/lib/i18n";
import { CASES, DIMENSIONS, SEARCH_EVIDENCE_PREFIX, SEARCH_PLATFORMS, mergeSearchEvidence, searchToEvidence, simulateAnswer, summarize, type ResearchMode, type SearchResult } from "@/lib/search-research";
import { useWorkspace } from "@/lib/workspace-store";

const TITLE = "AI 用户搜索与决策研究 · AI Search & Decision Research";
const DESC = "B2B 采购研究与 B2C 消费研究共用一套 AI 搜索研究流程；所有 AI 回答均为模拟回答。";

export const Route = createFileRoute("/consumer/research")({
  head: () => ({ meta: [{ title: TITLE }, { name: "description", content: DESC }, { property: "og:title", content: TITLE }, { property: "og:description", content: DESC }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: SearchResearchPage,
});

function SearchResearchPage() {
  const { t, locale } = useLanguage();
  const L = (b: { zh: string; en: string }) => (locale === "zh" ? b.zh : b.en);
  const { search, setSearch } = useConsumer();
  const { brief } = useDualLink();
  const { evidence, setEvidence, researchQuestions } = useWorkspace();
  const mode = search.mode;
  const kase = CASES[mode];
  const results = search.results[mode];
  const sum = summarize(mode, results);

  const setMode = (m: ResearchMode) => setSearch({ ...search, mode: m });
  const togglePlatform = (p: (typeof SEARCH_PLATFORMS)[number]) =>
    setSearch({ ...search, platforms: search.platforms.includes(p) ? search.platforms.filter((x) => x !== p) : [...search.platforms, p] });
  const ask = (qid: string) => {
    if (!search.platforms.length) { toast.error(t("请至少选择一个研究平台", "Select at least one platform")); return; }
    const fresh = search.platforms.map((p) => simulateAnswer(mode, qid, p)).filter((r): r is SearchResult => !!r);
    const kept = results.filter((r) => !(r.id === qid && search.platforms.includes(r.platform)));
    setSearch({ ...search, results: { ...search.results, [mode]: [...kept, ...fresh] }, returnedAt: mode === "b2b" ? "" : search.returnedAt });
  };
  const giveBack = () => {
    const metric = researchQuestions.find((q) => q.kind === "ai-metric")?.id ?? "";
    const buyer = researchQuestions.find((q) => q.kind !== "ai-metric")?.id ?? metric;
    const now = new Date().toISOString();
    setEvidence(mergeSearchEvidence(evidence, searchToEvidence(results, { metric, buyer }, now)));
    setSearch({ ...search, returnedAt: now });
    toast.success(t("已同步至 B 端买家调研", "Synced to brand-side buyer research"));
  };
  const download = () => {
    const lines = [
      `# ${L(kase.title)} — ${t("研究报告（演示）", "Research report (demo)")}`,
      `${t("需求", "Need")}: ${search.need[mode] || L(kase.need)}`,
      `${t("所有 AI 回答均为模拟回答，非真实平台结果。", "All AI answers are simulated, not live platform results.")}`,
      "",
      ...sum.brands.map((b) => `- ${b.brand}: ${t("提及", "mentioned")} ${b.mentioned}/${sum.total}, ${t("推荐", "recommended")} ${b.recommended}, ${t("引用", "cited")} ${b.cited}`),
      "",
      `${t("决策因素", "Decision factors")}: ${sum.factors.map(L).join(", ")}`,
      ...sum.sources.map((s) => `- ${s.title}: ${s.url} (${L(s.note)})`),
      "",
      ...results.map((r) => `## [${r.platform}] ${L(r.q)}\n${L(r.answer)}${r.price ? `\n${t("价格区间", "Price range")}: ${L(r.price)}` : ""}`),
    ];
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/markdown" }));
    const a = document.createElement("a");
    a.href = url; a.download = `${mode}-search-research.md`; a.click(); URL.revokeObjectURL(url);
  };
  const returnedCount = evidence.filter((e) => e.id.startsWith(SEARCH_EVIDENCE_PREFIX)).length;

  return (
    <>
      <><div className="mb-4 flex justify-end"><Button asChild><Link to="/consumer">{t("下一步：需求分析", "Next: Demand Analysis")}</Link></Button></div></>
      <PageHeading label="00 · AI SEARCH & DECISION RESEARCH" title={t("AI 用户搜索与决策研究", "AI Search & Decision Research")} description={t("选择研究模式、平台与问题，查看模拟 AI 回答，提取品牌、推荐理由、引用来源与决策因素。所有回答为模拟回答 / Simulated Response。", "Pick a mode, platforms and questions to view simulated AI answers and extract brands, reasons, sources and decision factors. All answers are simulated.")} />

      <section className="form-section" aria-label={t("研究模式", "Research mode")}>
        <div className="grid gap-3 sm:grid-cols-2">
          {(["b2b", "b2c"] as const).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={`rounded-lg border p-4 text-left ${mode === m ? "border-primary bg-primary/5" : "border-border bg-card"}`}>
              <strong>{m === "b2b" ? t("模式 A：B2B 采购研究", "Mode A: B2B Buyer Research") : t("模式 B：B2C 消费研究", "Mode B: B2C Consumer Research")}</strong>
              <p className="mt-1 text-sm text-muted-foreground">{m === "b2b" ? t("企业采购人员 · 默认案例 Allshelter 工业篷房", "Industrial buyers · default case Allshelter") : t("普通消费者 · 默认案例游戏耳机", "Consumers · default case gaming headsets")}</p>
            </button>
          ))}
        </div>
        {mode === "b2b" && brief && (
          <p className="mt-3 rounded-md bg-muted px-3 py-2 text-sm">{t("由 B 端诊断驱动：", "Driven by brand diagnosis: ")}{brief.brand} · {brief.issues.slice(0, 3).join("；")}</p>
        )}
        <div className="mt-4">
          <label className="field-label" htmlFor="sr-need">{t("1. 研究需求", "1. Research need")}</label>
          <Input id="sr-need" placeholder={L(kase.need)} value={search.need[mode]} onChange={(e) => setSearch({ ...search, need: { ...search.need, [mode]: e.target.value }, results: { ...search.results, [mode]: [] } })} />
          <p className="mt-1 text-xs text-muted-foreground">{t("修改需求会清空本模式的旧回答；后续四个界面读取同一研究上下文。","Editing the need clears this mode’s old answers; the next four stages read the same context.")} {t("自定义需求会写入报告；预置模拟回答仅覆盖下方示例问题。", "Custom needs go into the report; preset simulated answers only cover the example questions below.")}</p>
        </div>
        <fieldset className="mt-4">
          <legend className="field-label">{t("2. 研究平台", "2. Platforms")}</legend>
          <div className="flex flex-wrap gap-2">
            {SEARCH_PLATFORMS.map((p) => (
              <label key={p} className="flex items-center gap-2 rounded-md border border-border px-3 py-1.5 text-sm">
                <input type="checkbox" checked={search.platforms.includes(p)} onChange={() => togglePlatform(p)} /> {p}
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <section className="form-section">
        <SectionHeading title={t("3. 研究问题（点击查看模拟回答）", "3. Research questions (click for simulated answers)")} subtitle={t("分析维度：", "Dimensions: ") + DIMENSIONS[mode].map(L).join(" · ")} />
        <ol className="space-y-2">
          {kase.questions.map((q, i) => (
            <li key={q.id}>
              <button type="button" onClick={() => ask(q.id)} className="w-full rounded-md border border-border bg-card px-3 py-2 text-left text-sm hover:border-primary">
                <span className="font-medium">{i + 1}. {q.q.en}</span>
                <span className="block text-muted-foreground">{q.q.zh}</span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      {results.length > 0 && (
        <section className="form-section" aria-label={t("模拟 AI 回答", "Simulated AI answers")}>
          <SectionHeading title={t("4–6. 模拟 AI 回答与提取", "4–6. Simulated answers & extraction")} subtitle={t("模拟回答 / Simulated Response，不代表真实平台输出", "Simulated Response — not real platform output")} />
          <div className="space-y-3">
            {results.map((r) => (
              <article key={r.id + r.platform} className="rounded-lg border border-border p-4 text-sm">
                <div className="flex flex-wrap items-center gap-2"><span className="rounded bg-muted px-2 py-0.5 text-xs">{t("模拟回答", "Simulated Response")}</span><strong>{r.platform}</strong><span className="min-w-0 text-muted-foreground">{L(r.q)}</span></div>
                <p className="mt-2 leading-6">{L(r.answer)}</p>
                <ul className="mt-2 space-y-1 text-muted-foreground">
                  <li>{mode === "b2b" ? t("提及供应商", "Suppliers mentioned") : t("提及品牌", "Brands mentioned")}：{r.mentioned.join("、") || t("无", "None")}</li>
                  <li>{t("推荐", "Recommended")}：{r.recommended.join("、") || t("无", "None")}</li>
                  {r.reasons.length > 0 && <li>{t("推荐理由", "Reasons")}：{r.reasons.map((x) => `${x.brand} — ${L(x.text)}`).join("；")}</li>}
                  {r.price && <li>{t("价格区间", "Price range")}：{L(r.price)}</li>}
                  <li>{t("引用来源", "Cited sources")}：{r.citedSources.length ? r.citedSources.map((s) => <a key={s.url} className="mr-2 underline" href={s.url} target="_blank" rel="noreferrer">{s.title}</a>) : t("无引用（待核验）", "None (to verify)")}</li>
                  <li>{t("决策因素", "Decision factors")}：{r.factors.map(L).join("、")}</li>
                </ul>
              </article>
            ))}
          </div>
        </section>
      )}

      {results.length > 0 && (
        <section className="form-section" aria-label={t("研究结果", "Research results")}>
          <SectionHeading title={t("7–8. 决策因素与研究结果", "7–8. Decision factors & results")} subtitle={t("演示数据 / Demo Data", "Demo Data")} />
          <div className="table-wrap overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr><th className="text-left">{mode === "b2b" ? t("供应商", "Supplier") : t("品牌", "Brand")}</th><th>{t("提及", "Mentioned")}</th><th>{t("推荐", "Recommended")}</th><th>{t("引用", "Cited")}</th></tr></thead>
              <tbody>{sum.brands.map((b) => <tr key={b.brand}><td>{b.brand}</td><td className="text-center">{b.mentioned}/{sum.total}</td><td className="text-center">{b.recommended}</td><td className="text-center">{b.cited}</td></tr>)}</tbody>
            </table>
          </div>
          <p className="mt-3 text-sm">{t("用户决策因素", "Decision factors")}：{sum.factors.map(L).join("、")}</p>
          <p className="mt-2 text-sm text-muted-foreground">
            {mode === "b2b"
              ? t("研究总结：官网资料可支撑产品与技术信息来源，行业规范说明采购要求；品牌在 AI 回答中的推荐与引用表现仍缺少真实 AI 引用记录，需进一步验证。", "Summary: official sites can source product and technical information and standards explain buyer requirements; brand recommendation and citation in AI answers still lack real AI citation records and need verification.")
              : t("消费决策总结：以上推荐与理由来自模拟回答，价格和参数需以品牌官网或零售渠道核验后再做购买决定。", "Consumer summary: recommendations come from simulated answers; verify prices and specs on brand or retail sites before buying.")}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" onClick={download}><Download />{mode === "b2b" ? t("下载研究报告", "Download report") : t("下载消费决策研究报告", "Download consumer decision report")}</Button>
            {mode === "b2b" ? (
              <>
                <Button onClick={giveBack} disabled={!!search.returnedAt}><Undo2 />{search.returnedAt ? t("已同步至 B 端买家调研", "Synced to brand-side research") : t("同步至 B 端买家调研", "Sync to brand-side buyer research")}</Button>
                {returnedCount > 0 && <Button variant="ghost" asChild><Link to="/research">{t(`查看 B 端买家调研（${returnedCount} 条）`, `View buyer research (${returnedCount})`)}</Link></Button>}
              </>
            ) : (
              <span className="self-center text-xs text-muted-foreground">{t("B2C 研究独立保存，未关联企业项目。", "B2C research is saved independently, not linked to a brand project.")}</span>
            )}
          </div>
        </section>
      )}
    </>
  );
}
