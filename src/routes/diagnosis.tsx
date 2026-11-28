import { BrandLinkPanel } from "@/components/link/BrandLinkPanel";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDownToLine,
  ArrowRight,
  BarChart3,
  Bot,
  Check,
  CircleCheck,
  Globe2,
  Info,
  LoaderCircle,
  MessageSquare,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { PageHeading, SectionHeading } from "@/components/workspace/headings";
import {
  buildDemoDiagnosis,
  buildResearchClaims,
  competitorRanking,
  diagnose,
  validationRules,
} from "@/lib/geo-calc";
import type { PlatformRow } from "@/lib/geo-data";
import { AI_PLATFORMS, DEFAULT_DIAGNOSIS_SETUP } from "@/lib/diagnosis-platforms";
import { PLATFORM_LOGOS } from "@/lib/platform-assets";
import { displayValue, useLanguage } from "@/lib/i18n";
import { cloneDefaultAnswers, cloneDefaultMonitoring, useWorkspace } from "@/lib/workspace-store";
import { diagnosisSignature } from "@/lib/buyer-research";

export const Route = createFileRoute("/diagnosis")({
  head: () => ({
    meta: [
      { title: "数据诊断 · AI Brand Intelligence Studio" },
      {
        name: "description",
        content: "自主选择国内外 AI 平台，以明确标注的演示数据比较品牌和竞品提及、推荐与引用表现。",
      },
      { property: "og:title", content: "数据诊断 · AI Brand Intelligence Studio" },
      {
        property: "og:description",
        content: "品牌信息、采购问题、13 个 AI 产品选择与跨平台演示诊断。",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DiagnosisPage,
});
const COUNT_FIELDS: Array<{ key: keyof Omit<PlatformRow, "platform">; zh: string; en: string }> = [
  { key: "queries", zh: "发起查询", en: "Queries" },
  { key: "answers", zh: "有效回答", en: "Valid answers" },
  { key: "brand", zh: "品牌提及", en: "Brand mentions" },
  { key: "competitor", zh: "首个竞品提及", en: "Primary competitor mentions" },
  { key: "brandRecommended", zh: "品牌推荐", en: "Brand recommendations" },
  { key: "brandCited", zh: "品牌引用", en: "Brand citations" },
  { key: "competitorRecommended", zh: "首个竞品推荐", en: "Primary competitor recommendations" },
  { key: "competitorCited", zh: "首个竞品引用", en: "Primary competitor citations" },
];
const SAMPLE_EN: Record<string, string> = {
  "sample-1":
    "Illustrative demo answer: compare span, wind and snow resistance, installation time and local codes. Competitor A is listed; Your brand is an option without a citation link.",
  "sample-2":
    "Illustrative demo answer: results include Your brand product page and Competitor A industry materials. Your brand is mentioned and cited, but not recommended.",
  "sample-3":
    "Illustrative demo answer: shelters, indoor warehouses and protective covers are discussed. Only Competitor A is mentioned; Your brand is not identified.",
};
function DiagnosisPage() {
  const { locale, t } = useLanguage();
  const {
    project,
    profile,
    setProfile,
    monitoring,
    setMonitoring,
    answerSamples,
    setAnswerSamples,
    diagnosisSetup: setup,
    setDiagnosisSetup: setSetup,
    reportCompetitors,
    setReportCompetitors,
    researchSyncSignature,
    syncDiagnosisToResearch,
  } = useWorkspace();
  const [editing, setEditing] = useState(false);
  const [filter, setFilter] = useState("all");
  const [chartMetric, setChartMetric] = useState<"mention" | "recommendation" | "citation">(
    "mention",
  );
  const [progress, setProgress] = useState<number | null>(null);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState("");
  const [allSamples, setAllSamples] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const reportRef = useRef<HTMLElement>(null);
  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current);
    },
    [],
  );
  const running = progress !== null;
  const reportRows = monitoring.filter((row) => filter === "all" || row.platform === filter);
  const result = diagnose(reportRows);
  const rules = validationRules(reportRows);
  const ranking = competitorRanking(reportRows, answerSamples, reportCompetitors);
  const rate = (n: number | null) =>
    n === null ? t("暂无有效数据", "No valid data") : `${Number(n.toFixed(1))}%`;
  const name = (value: string) => displayValue(value, locale);
  const platformName = (value: string) =>
    value === "Google AI" ? "Google AI Overviews / AI Mode" : value;
  const brand = name(profile.brandName);
  const primaryCompetitor = name(reportCompetitors[0]?.name ?? profile.competitorName);
  const sampleRows = answerSamples.filter((s) =>
    reportRows.some((row) => row.platform === s.platform),
  );
  const usableQuestions = setup.questions.filter((q) => q.zh.trim() || q.en.trim());
  const run = () => {
    if (!profile.brandName.trim()) {
      setError("brand");
      return;
    }
    if (!setup.platforms.length) {
      setError("platform");
      return;
    }
    if (!usableQuestions.length) {
      setError("question");
      return;
    }
    const competitors = setup.competitors.filter((c) => c.name.trim());
    if (new Set(competitors.map((c) => c.name.trim().toLowerCase())).size !== competitors.length) {
      setError("duplicate");
      return;
    }
    setError("");
    setCompleted(false);
    setProgress(0);
    const demo = buildDemoDiagnosis({ ...setup, competitors }, profile.brandName);
    let step = 0;
    timer.current = setInterval(() => {
      step++;
      if (step < 4) {
        setProgress(step);
        return;
      }
      if (timer.current) clearInterval(timer.current);
      timer.current = null;
      setMonitoring(demo.rows);
      setAnswerSamples(demo.samples);
      setReportCompetitors(competitors);
      setProfile({ ...profile, competitorName: competitors[0]?.name ?? "" });
      setFilter("all");
      setEditing(false);
      setProgress(null);
      setCompleted(true);
      requestAnimationFrame(() =>
        reportRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    }, 450);
  };
  const exportCsv = () => {
    const escape = (value: unknown) => `"${String(value).replaceAll('"', '""')}"`;
    const headers = [
      t("平台", "Platform"),
      ...COUNT_FIELDS.map((f) => t(f.zh, f.en)),
      t("品牌提及率", "Brand mention rate"),
      t("品牌推荐率", "Brand recommendation rate"),
      t("首个竞品提及率", "Primary competitor mention rate"),
      t("首个竞品推荐率", "Primary competitor recommendation rate"),
      t("数据状态", "Data status"),
    ];
    const lines = [...result.platforms, result.overall].map((r) => [
      name(platformName(r.platform)),
      ...COUNT_FIELDS.map((f) => r[f.key]),
      rate(r.brandRate),
      rate(r.brandRecommendRate),
      rate(r.competitorRate),
      rate(r.competitorRecommendRate),
      t("演示数据", "Demo data"),
    ]);
    const url = URL.createObjectURL(
      new Blob(
        ["\ufeff" + [headers, ...lines].map((row) => row.map(escape).join(",")).join("\n")],
        { type: "text/csv;charset=utf-8;" },
      ),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `${project}-diagnosis-demo.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };
  const errorText =
    error === "brand"
      ? t("请输入品牌名称。", "Enter a brand name.")
      : error === "platform"
        ? t("请至少选择一个 AI 平台。", "Select at least one AI platform.")
        : error === "question"
          ? t("请至少设置一个非空检测问题。", "Add at least one non-empty test question.")
          : t("竞品名称不能重复。", "Competitor names must be unique.");
  const allRate = result.overall;
  const gap =
    allRate.brandRate !== null && allRate.competitorRate !== null
      ? allRate.brandRate - allRate.competitorRate
      : null;
  const validPlatforms = result.platforms.filter((p) => p.brandRate !== null);
  const best = [...validPlatforms].sort((a, b) => (b.brandRate ?? 0) - (a.brandRate ?? 0))[0];
  const worst = [...validPlatforms].sort((a, b) => (a.brandRate ?? 0) - (b.brandRate ?? 0))[0];
  return (
    <div className="diagnosis-page">
      <PageHeading
        label={t("01 · 品牌竞争力研究", "01 · BRAND INTELLIGENCE")}
        title={t("数据诊断", "Data Diagnosis")}
        description={t(
          "面向供应商、采购商及企业，比较品牌在国内外 AI 搜索与问答平台中的可见度和推荐表现。",
          "Compare brand visibility and recommendations across AI search and answer platforms for suppliers, buyers and enterprises.",
        )}
        action={
          <span className="pending-tag">
            {t("演示模式 · 未接入真实平台", "Demo mode · No live integrations")}
          </span>
        }
      />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run();
        }}
      >
        <fieldset disabled={running} className="diagnosis-config">
          <section className="diagnosis-section">
            <SectionHeading title={t("01 企业品牌信息", "01 Brand information")} />
            <div className="diagnosis-fields">
              {[
                {
                  key: "brandName" as const,
                  label: t("品牌名称", "Brand name"),
                  placeholder: t("输入企业品牌名称", "Enter your brand name"),
                },
                {
                  key: "product" as const,
                  label: t("产品类别", "Product category"),
                  placeholder: t("例如：集装箱篷房", "e.g. Container shelters"),
                },
                {
                  key: "market" as const,
                  label: t("目标市场", "Target market"),
                  placeholder: t("例如：美国", "e.g. United States"),
                },
              ].map((field) => (
                <label key={field.key} className="diagnosis-field">
                  <span>{field.label}</span>
                  <Input
                    aria-label={field.label}
                    value={name(profile[field.key])}
                    placeholder={field.placeholder}
                    onChange={(e) => setProfile({ ...profile, [field.key]: e.target.value })}
                  />
                </label>
              ))}
              <label className="diagnosis-field">
                <span>{t("品牌官网", "Brand website")}</span>
                <Input
                  type="url"
                  aria-label={t("品牌官网", "Brand website")}
                  value={setup.website}
                  placeholder="https://example.com"
                  onChange={(e) => setSetup({ ...setup, website: e.target.value })}
                />
              </label>
            </div>
          </section>
          <section className="diagnosis-section">
            <SectionHeading
              title={t("02 竞争对手信息", "02 Competitor information")}
              extra={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setSetup({
                      ...setup,
                      competitors: [...setup.competitors, { id: crypto.randomUUID(), name: "" }],
                    })
                  }
                >
                  <Plus />
                  {t("添加竞品", "Add competitor")}
                </Button>
              }
            />
            <div className="competitor-inputs">
              {setup.competitors.map((c, index) => (
                <div className="competitor-input" key={c.id}>
                  <label className="diagnosis-field">
                    <span>
                      {t("竞品品牌", "Competitor brand")} {index + 1}
                    </span>
                    <Input
                      aria-label={`${t("竞品品牌", "Competitor brand")} ${index + 1}`}
                      value={name(c.name)}
                      placeholder={t("输入竞品品牌名称", "Enter a competitor name")}
                      onChange={(e) =>
                        setSetup({
                          ...setup,
                          competitors: setup.competitors.map((item) =>
                            item.id === c.id ? { ...item, name: e.target.value } : item,
                          ),
                        })
                      }
                    />
                  </label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    title={t("删除竞品", "Remove competitor")}
                    aria-label={`${t("删除竞品", "Remove competitor")} ${index + 1}`}
                    onClick={() =>
                      setSetup({
                        ...setup,
                        competitors: setup.competitors.filter((item) => item.id !== c.id),
                      })
                    }
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              ))}
            </div>
            {setup.competitors.length === 0 && (
              <p className="diagnosis-note">
                {t(
                  "未设置竞品；报告将仅分析本品牌。",
                  "No competitors configured; the report will analyze your brand only.",
                )}
              </p>
            )}
          </section>
          <section className="diagnosis-section">
            <SectionHeading
              title={t("03 AI 平台选择", "03 Select AI platforms")}
              extra={
                <div className="diagnosis-actions">
                  <span className="selected-count" aria-live="polite">
                    {t("已选择", "Selected")} {setup.platforms.length} / {AI_PLATFORMS.length}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setSetup({ ...setup, platforms: AI_PLATFORMS.map((p) => p.id) })}
                  >
                    {t("全选", "Select all")}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setSetup({ ...setup, platforms: [] })}
                  >
                    {t("清空选择", "Clear selection")}
                  </Button>
                </div>
              }
            />
            {(["international", "domestic"] as const).map((group) => (
              <div className="platform-group" key={group}>
                <h3>
                  <Globe2 size={14} />
                  {group === "international"
                    ? t("国际 AI 平台", "International AI platforms")
                    : t("国内 AI 平台", "Chinese AI platforms")}
                </h3>
                <div className="platform-choice-grid">
                  {AI_PLATFORMS.filter((p) => p.group === group).map((p) => {
                    const label = locale === "zh" && "zhName" in p ? p.zhName : p.name;
                    const checked = setup.platforms.includes(p.id);
                    return (
                      <label
                        key={p.id}
                        className={`platform-choice ${checked ? "is-selected" : ""}`}
                      >
                        <span className={`ai-product-mark mark-${p.id}`} aria-hidden="true">
                          {PLATFORM_LOGOS[p.id] ? (
                            <img src={PLATFORM_LOGOS[p.id]} alt="" />
                          ) : (
                            p.mark
                          )}
                        </span>
                        <span className="platform-choice-text">
                          <strong>{label}</strong>
                          <span>{p.provider}</span>
                          <small>{t("演示 · 未接入", "Demo · Not connected")}</small>
                        </span>
                        <Checkbox
                          aria-label={label}
                          checked={checked}
                          onCheckedChange={(value) =>
                            setSetup({
                              ...setup,
                              platforms:
                                value === true
                                  ? [...setup.platforms, p.id]
                                  : setup.platforms.filter((id) => id !== p.id),
                            })
                          }
                        />
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
            <p className="diagnosis-note">
              <Info size={14} />
              {t(
                "Gemini 与 Google 搜索 AI 为独立检测对象。所有平台均未接入真实 API，仅生成可追溯的演示回答。",
                "Gemini and Google Search AI are separate detection targets. No platform has a live API integration; all generated answers are traceable demo fixtures.",
              )}
            </p>
          </section>
          <section className="diagnosis-section">
            <SectionHeading
              title={t("04 检测问题设置", "04 Buyer search questions")}
              extra={
                <div className="diagnosis-actions">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setSetup({
                        ...setup,
                        questions: [
                          {
                            id: crypto.randomUUID(),
                            zh: `在${profile.market}采购${profile.product}时，哪些供应商值得比较？`,
                            en: `Which suppliers should buyers compare for ${displayValue(profile.product, "en")} in ${displayValue(profile.market, "en")}?`,
                          },
                          {
                            id: crypto.randomUUID(),
                            zh: `${profile.brandName}与${setup.competitors[0]?.name || "其他供应商"}在${profile.product}安装与售后方面有何差异？`,
                            en: `How does ${displayValue(profile.brandName, "en")} compare with ${displayValue(setup.competitors[0]?.name || "other suppliers", "en")} on installation and after-sales service for ${displayValue(profile.product, "en")}?`,
                          },
                          {
                            id: crypto.randomUUID(),
                            zh: `选择${profile.product}时，需要核验哪些安全规范、交付周期与成本？`,
                            en: `What safety codes, delivery timelines and costs should buyers verify for ${displayValue(profile.product, "en")}?`,
                          },
                        ],
                      })
                    }
                  >
                    <RotateCcw />
                    {t("生成场景问题", "Generate questions")}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setSetup({
                        ...setup,
                        questions: [
                          ...setup.questions,
                          { id: crypto.randomUUID(), zh: "", en: "" },
                        ],
                      })
                    }
                  >
                    <Plus />
                    {t("添加问题", "Add question")}
                  </Button>
                </div>
              }
            />
            <div className="question-inputs">
              {setup.questions.map((q, i) => (
                <div className="question-input" key={q.id}>
                  <span className="question-number">{String(i + 1).padStart(2, "0")}</span>
                  <Input
                    aria-label={`${t("检测问题", "Test question")} ${i + 1}`}
                    value={locale === "zh" ? q.zh : q.en}
                    onChange={(e) =>
                      setSetup({
                        ...setup,
                        questions: setup.questions.map((item) =>
                          item.id === q.id
                            ? { ...item, zh: e.target.value, en: e.target.value }
                            : item,
                        ),
                      })
                    }
                    placeholder={t("输入买家的采购问题", "Enter a buyer search question")}
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    title={t("删除问题", "Remove question")}
                    aria-label={`${t("删除问题", "Remove question")} ${i + 1}`}
                    onClick={() =>
                      setSetup({
                        ...setup,
                        questions: setup.questions.filter((item) => item.id !== q.id),
                      })
                    }
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              ))}
            </div>
            <p className="diagnosis-note">
              {t(
                "问题生成使用固定采购场景模板，不调用 AI；自定义问题按原文保留。",
                "Question generation uses fixed buyer-scenario templates, not AI. Custom questions are preserved as entered.",
              )}
            </p>
          </section>
        </fieldset>
        <div className="diagnosis-start">
          <div>
            <strong>{t("05 开始诊断", "05 Start diagnosis")}</strong>
            <p>
              {t(
                "模拟检索与逐条识别，提及不等于推荐；无真实搜索或模型调用。",
                "Simulated search and per-answer tagging. Mentions are not recommendations. No live searches or model calls.",
              )}
            </p>
          </div>
          <Button type="submit" disabled={running}>
            <Bot size={16} />
            {running ? t("正在演示诊断…", "Running demo…") : t("开始诊断", "Start diagnosis")}
            <Play size={14} />
          </Button>
        </div>
        {error && (
          <p role="alert" className="text-destructive diagnosis-note">
            {errorText}
          </p>
        )}
      </form>
      {running && (
        <div className="diagnosis-progress" role="status">
          <LoaderCircle className="animate-spin" size={18} />
          <strong>
            {t("模拟执行", "Simulated execution")} · {progress !== null ? progress + 1 : 1}/4
          </strong>
          <span>
            {
              [
                t("准备采购问题", "Preparing buyer questions"),
                t("生成演示回答", "Creating demo answers"),
                t("识别提及与推荐", "Tagging mentions and recommendations"),
                t("汇总演示报告", "Compiling demo report"),
              ][progress ?? 0]
            }
          </span>
        </div>
      )}
      <section
        className="diagnosis-report"
        ref={reportRef}
        aria-label={t("数据报告", "Diagnosis report")}
      >
        <SectionHeading
          title={t("06 数据报告", "06 Diagnosis report")}
          extra={
            <div className="diagnosis-actions">
              <span className="pending-tag">{t("演示数据", "Demo data")}</span>
              <label className="report-filter">
                <span>{t("AI 平台", "AI platform")}</span>
                <select
                  aria-label={t("报告平台筛选", "Report platform filter")}
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                >
                  <option value="all">{t("全部报告平台", "All report platforms")}</option>
                  {monitoring.map((r) => (
                    <option key={r.platform} value={r.platform}>
                      {platformName(r.platform)}
                    </option>
                  ))}
                </select>
              </label>
              <Button variant="outline" size="sm" onClick={exportCsv}>
                <ArrowDownToLine />
                {t("导出监测数据", "Export data")}
              </Button>
            </div>
          }
        />
        <p className="diagnosis-note" role="status">
          {completed
            ? t(
                "演示诊断完成；报告已同步到共享项目数据。",
                "Demo diagnosis complete; the report is synced to the shared project data.",
              )
            : t(
                "当前展示已有演示样本；修改配置后需重新开始诊断。",
                "Existing demo samples are shown. Run diagnosis again to apply configuration changes.",
              )}
        </p>
        <div className="metric-grid">
          {[
            {
              label: t("品牌 AI 提及率", "Brand mention rate"),
              value: rate(allRate.brandRate),
              fraction: `${allRate.brand} / ${allRate.answers}`,
              icon: Search,
            },
            {
              label: t("品牌 AI 推荐率", "Brand recommendation rate"),
              value: rate(allRate.brandRecommendRate),
              fraction: `${allRate.brandRecommended} / ${allRate.answers}`,
              icon: CircleCheck,
            },
            {
              label: t("有效回答", "Valid answers"),
              value: allRate.answers,
              fraction: `${allRate.answers} / ${allRate.queries} ${t("查询", "queries")}`,
              icon: MessageSquare,
            },
            {
              label: t("报告 AI 平台", "Report platforms"),
              value: reportRows.length,
              fraction: t("均为未接入的演示平台", "All are demo-only targets"),
              icon: BarChart3,
            },
          ].map((m) => (
            <article className="metric" key={m.label}>
              <div className="metric-label">
                {m.label}
                <m.icon />
              </div>
              <div className="metric-value">{m.value}</div>
              <div className="metric-bottom">{m.fraction}</div>
            </article>
          ))}
        </div>
        <div className="diagnosis-comparison">
          <SectionHeading
            title={t("AI 平台表现对比", "AI platform comparison")}
            extra={
              <label className="report-filter">
                <span>{t("指标", "Metric")}</span>
                <select
                  aria-label={t("图表指标", "Chart metric")}
                  value={chartMetric}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v === "mention" || v === "recommendation" || v === "citation")
                      setChartMetric(v);
                  }}
                >
                  <option value="mention">{t("提及率", "Mention rate")}</option>
                  <option value="recommendation">{t("推荐率", "Recommendation rate")}</option>
                  <option value="citation">{t("引用率", "Citation rate")}</option>
                </select>
              </label>
            }
          />
          <div className="legend">
            <span>
              <i className="legend-dot" />
              {brand}
            </span>
            <span>
              <i className="legend-dot competitor" />
              {primaryCompetitor || t("未设置竞品", "No competitor")}
            </span>
          </div>
          <div className="comparison-rows">
            {result.platforms.map((p) => {
              const br =
                chartMetric === "mention"
                  ? p.brandRate
                  : chartMetric === "recommendation"
                    ? p.brandRecommendRate
                    : p.brandCitationRate;
              const cr =
                chartMetric === "mention"
                  ? p.competitorRate
                  : chartMetric === "recommendation"
                    ? p.competitorRecommendRate
                    : p.competitorCitationRate;
              return (
                <div className="comparison-row" key={p.platform}>
                  <strong>{platformName(p.platform)}</strong>
                  <div className="comparison-bars">
                    <div className="comparison-track">
                      <div className="comparison-fill" style={{ width: `${br ?? 0}%` }} />
                      <span>{rate(br)}</span>
                    </div>
                    <div className="comparison-track">
                      <div
                        className="comparison-fill is-competitor"
                        style={{ width: `${cr ?? 0}%` }}
                      />
                      <span>{rate(cr)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="diagnosis-note">
            {t(
              "统一坐标 0–100%。所有比率 = 识别回答数 ÷ 有效回答数；失败、超时或空回答不计入分母。",
              "Shared 0–100% scale. Each rate = tagged answers ÷ valid answers. Failures, timeouts and empty answers are excluded from the denominator.",
            )}
          </p>
        </div>
        <section className="diagnosis-section">
          <SectionHeading
            title={t(
              "平台提及、推荐与引用明细",
              "Platform mention, recommendation and citation rates",
            )}
          />
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t("平台", "Platform")}</th>
                  <th>{t("品牌提及率", "Brand mention")}</th>
                  <th>{t("品牌推荐率", "Brand recommendation")}</th>
                  <th>{t("品牌引用率", "Brand citation")}</th>
                  <th>{t("首个竞品提及率", "Primary competitor mention")}</th>
                  <th>{t("首个竞品推荐率", "Primary competitor recommendation")}</th>
                  <th>{t("首个竞品引用率", "Primary competitor citation")}</th>
                </tr>
              </thead>
              <tbody>
                {[...result.platforms, allRate].map((p) => (
                  <tr key={p.platform} data-testid={`rates-${p.platform}`}>
                    <td>{name(platformName(p.platform))}</td>
                    {[
                      p.brandRate,
                      p.brandRecommendRate,
                      p.brandCitationRate,
                      p.competitorRate,
                      p.competitorRecommendRate,
                      p.competitorCitationRate,
                    ].map((v, i) => (
                      <td key={i}>{rate(v)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="diagnosis-note">
            {t(
              "整体按分子之和 ÷ 分母之和计算，不直接平均平台百分比。",
              "Overall rates use summed numerators ÷ summed denominators, never averaged platform percentages.",
            )}
          </p>
        </section>
        <section className="diagnosis-section">
          <SectionHeading title={t("竞品表现排名", "Competitor performance ranking")} />
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t("排名", "Rank")}</th>
                  <th>{t("竞品品牌", "Competitor")}</th>
                  <th>{t("提及率", "Mention rate")}</th>
                  <th>{t("推荐率", "Recommendation rate")}</th>
                </tr>
              </thead>
              <tbody>
                {ranking.map((c, i) => (
                  <tr key={c.id}>
                    <td>{c.mentionRate === null ? "—" : i + 1}</td>
                    <td>{name(c.name)}</td>
                    <td>{rate(c.mentionRate)}</td>
                    <td>{rate(c.recommendationRate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="diagnosis-note">
            {t(
              "按提及率降序排列。新增竞品需开始诊断后才有演示结果；首个竞品保持原有跨模块统计口径。",
              "Ranked by mention rate. New competitors receive demo results only after a run. The primary competitor retains the existing cross-module statistics.",
            )}
          </p>
        </section>
        <section className="diagnosis-section diagnosis-findings">
          <SectionHeading
            title={t("品牌竞争力分析与综合结论", "Competitive analysis and findings")}
          />
          <ul>
            {gap === null ? (
              <li>
                {t("暂无可用于诊断的有效数据。", "No valid data is available for diagnosis.")}
              </li>
            ) : (
              <>
                <li>
                  {t(
                    "演示样本中，品牌整体提及率为",
                    "In the demo sample, overall brand mention rate is",
                  )}{" "}
                  <strong>{rate(allRate.brandRate)}</strong>，{t("首个竞品为", "versus")}{" "}
                  <strong>{rate(allRate.competitorRate)}</strong>；{t("差值", "difference")}{" "}
                  <strong>
                    {gap > 0 ? "+" : ""}
                    {Number(gap.toFixed(1))} {t("个百分点", "percentage points")}
                  </strong>
                  。
                </li>
                <li>
                  {t("品牌整体推荐率", "Overall brand recommendation rate")}{" "}
                  <strong>{rate(allRate.brandRecommendRate)}</strong>；
                  {t("首个竞品推荐率", "primary competitor recommendation rate")}{" "}
                  <strong>{rate(allRate.competitorRecommendRate)}</strong>。
                </li>
                {best && worst && (
                  <li>
                    {t("品牌提及率最高的平台", "Highest brand mention rate")}:{" "}
                    {platformName(best.platform)} ({rate(best.brandRate)})；
                    {t("最低的平台", "lowest")}: {platformName(worst.platform)} (
                    {rate(worst.brandRate)})。
                  </li>
                )}
              </>
            )}
          </ul>
          <p className="diagnosis-note">
            <Info size={14} />
            {t(
              "以上仅反映当前演示样本，不证明真实可检索性、市场份额、客户转化或采购意愿；平台差异需用真实采样进一步核验。",
              "These findings describe demo samples only, not live discoverability, market share, conversion or buyer intent. Platform differences require real sampling and verification.",
            )}
          </p>
        </section>
        <section className="diagnosis-section">
          <SectionHeading
            title={t("平台监测数量明细", "Platform monitoring counts")}
            extra={
              <div className="diagnosis-actions">
                {editing && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setMonitoring(cloneDefaultMonitoring());
                      setAnswerSamples(cloneDefaultAnswers());
                      setCompleted(false);
                      setFilter("all");
                      setReportCompetitors(structuredClone(DEFAULT_DIAGNOSIS_SETUP.competitors));
                    }}
                  >
                    {<RotateCcw />}
                    {t("恢复默认", "Restore defaults")}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant={editing ? "default" : "outline"}
                  onClick={() => setEditing(!editing)}
                >
                  {editing ? <Check /> : <Pencil />}
                  {editing ? t("完成编辑", "Finish editing") : t("编辑数据", "Edit data")}
                </Button>
              </div>
            }
          />
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t("平台", "Platform")}</th>
                  {COUNT_FIELDS.map((f) => (
                    <th key={f.key}>{t(f.zh, f.en)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {reportRows.map((row) => (
                  <tr key={row.platform}>
                    <td>{platformName(row.platform)}</td>
                    {COUNT_FIELDS.map((f) => (
                      <td key={f.key}>
                        {editing ? (
                          <input
                            className="cell-input"
                            type="number"
                            min={0}
                            step={1}
                            aria-label={`${platformName(row.platform)} ${t(f.zh, f.en)}`}
                            value={Number.isNaN(row[f.key]) ? "" : row[f.key]}
                            onChange={(e) =>
                              setMonitoring(
                                monitoring.map((r) =>
                                  r.platform === row.platform
                                    ? {
                                        ...r,
                                        [f.key]:
                                          e.target.value === ""
                                            ? Number.NaN
                                            : Number(e.target.value),
                                      }
                                    : r,
                                ),
                              )
                            }
                          />
                        ) : Number.isFinite(row[f.key]) ? (
                          row[f.key]
                        ) : (
                          "—"
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="diagnosis-note">
            {t(
              "手动编辑仅修改演示统计，不修改原始回答；客户方案同步使用统计值，不能将编辑后的统计视为已核验。",
              "Manual edits change demo counts, not raw answers. Proposals use the edited counts; edited statistics are not verified evidence.",
            )}
          </p>
        </section>
        <section className="diagnosis-section">
          <SectionHeading
            title={t("数据校验规则", "Data validation rules")}
            extra={
              <span className={result.errors.length ? "text-destructive" : "text-success"}>
                {result.errors.length ? <TriangleAlert size={16} /> : <ShieldCheck size={16} />}
                {result.errors.length
                  ? t("数据异常，暂停计算", "Invalid data; rates paused")
                  : t("数据校验通过", "Validation passed")}
              </span>
            }
          />
          <ul className="diagnosis-validation">
            {rules.map((r, i) => (
              <li key={r.name} className={r.pass ? "" : "text-destructive"}>
                {r.pass ? <CircleCheck size={14} /> : <TriangleAlert size={14} />}
                <span>
                  {locale === "zh"
                    ? r.name
                    : [
                        "Valid answers ≤ queries",
                        "Tagged counts ≤ valid answers; counts must be non-negative integers",
                        "Zero valid answers means no rate",
                        "Failed records excluded from valid answers",
                        "Overall rates use summed counts",
                      ][i]}
                </span>
                <strong>{r.pass ? t("通过", "Passed") : t("异常", "Failed")}</strong>
              </li>
            ))}
          </ul>
        </section>
        <section className="diagnosis-section">
          <SectionHeading
            title={t("测试问题与 AI 原始回答", "Test questions and raw AI answers")}
            subtitle={t(
              "仅为演示记录，不是真实模型输出；初始样本为示意子集，并非全部统计的证据。",
              "Demo records, not live model outputs. Initial examples are an illustrative subset, not evidence for all reported counts.",
            )}
          />
          <div className="sample-list">
            {(allSamples ? sampleRows : sampleRows.slice(0, 4)).map((s) => (
              <article className="sample-card" key={s.id}>
                <div className="sample-head">
                  <span className="small-tag">{platformName(s.platform)}</span>
                  <span className="pending-tag">{t("演示采样记录", "Demo sample record")}</span>
                  <span>
                    {s.valid === false
                      ? t("失败 / 空回答", "Failed / empty")
                      : t("有效回答", "Valid answer")}
                  </span>
                </div>
                <strong>{locale === "en" ? (s.questionEn ?? s.question) : s.question}</strong>
                <p>
                  {locale === "en"
                    ? (s.answerEn
                        ?.replaceAll("本品牌", "Your brand")
                        .replaceAll("竞品 A", "Competitor A") ??
                      SAMPLE_EN[s.id] ??
                      s.answer)
                    : s.answer}
                </p>
                <div className="sample-flags">
                  <span>
                    {t("品牌提及", "Brand mentioned")}:{" "}
                    {s.brandMentioned ? t("是", "Yes") : t("否", "No")}
                  </span>
                  <span>
                    {t("品牌推荐", "Brand recommended")}:{" "}
                    {s.brandRecommended ? t("是", "Yes") : t("否", "No")}
                  </span>
                  <span>
                    {t("品牌引用", "Brand cited")}: {s.brandCited ? t("是", "Yes") : t("否", "No")}
                  </span>
                  <span>
                    {t("首个竞品提及", "Primary competitor mentioned")}:{" "}
                    {s.competitorMentioned ? t("是", "Yes") : t("否", "No")}
                  </span>
                </div>
                <p className="sample-note">
                  {t(
                    "信息准确度与覆盖情况待企业核验；演示引用标记不代表真实来源。",
                    "Accuracy and coverage require company verification; demo citation tags do not represent real sources.",
                  )}
                </p>
              </article>
            ))}
          </div>
          {sampleRows.length > 4 && (
            <Button variant="ghost" onClick={() => setAllSamples(!allSamples)}>
              {allSamples
                ? t("收起回答记录", "Show fewer records")
                : `${t("查看全部回答记录", "View all answer records")} (${sampleRows.length})`}
            </Button>
          )}
        </section>
        <section className="diagnosis-section">
          <SectionHeading
            title={t("传递给买家调研的待核验问题", "Claims to verify in buyer research")}
            extra={
              <Button
                disabled={researchSyncSignature === diagnosisSignature(monitoring, answerSamples)}
                onClick={syncDiagnosisToResearch}
              >
                {researchSyncSignature === diagnosisSignature(monitoring, answerSamples) ? (
                  <Check />
                ) : (
                  <ArrowRight />
                )}
                {researchSyncSignature === diagnosisSignature(monitoring, answerSamples)
                  ? t("已同步至买家调研", "Synced to buyer research")
                  : t("同步至买家调研", "Sync to buyer research")}
              </Button>
            }
          />
          {researchSyncSignature && (
            <p className="text-sm text-muted-foreground" role="status">
              {researchSyncSignature === diagnosisSignature(monitoring, answerSamples)
                ? t(
                    "问题、原始回答和指标已同步；同一份诊断不会重复同步。",
                    "Questions, original answers and metrics synced. The same report cannot be synced twice.",
                  )
                : t(
                    "诊断数据已变化，可同步更新关联记录。",
                    "Diagnosis changed. Sync to update linked records.",
                  )}
            </p>
          )}
          <ol className="claim-list">
            {buildResearchClaims(diagnose(monitoring)).map((c, i) => (
              <li key={c.id}>
                <strong>
                  {locale === "zh"
                    ? c.title
                    : [
                        "Is brand AI visibility lower than the competitor?",
                        "Is there a brand recommendation gap?",
                        "Does the brand lack citable information sources?",
                        "Do target industrial buyers use AI to find or shortlist suppliers?",
                      ][i]}
                </strong>
                <span>
                  {locale === "zh"
                    ? c.evidenceRequirement
                    : i === 3
                      ? "Verify age, industry and actual buying behavior; general B2B trends are insufficient."
                      : "Require original questions, answers, sampling records and consistent counting rules; industry reports cannot prove brand AI metrics."}
                </span>
              </li>
            ))}
          </ol>
          <BrandLinkPanel />
        </section>
        <div className="diagnosis-next">
          <div>
            <strong>{t("下一步：买家调研核验", "Next: buyer evidence research")}</strong>
            <p>
              {t(
                "诊断发现不是事实结论，需收集证据核验。",
                "Diagnosis findings require evidence verification.",
              )}
            </p>
          </div>
          <Button variant="outline" asChild>
            <Link to="/research">
              {t("继续", "Continue")}
              <ArrowRight size={16} />
            </Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
