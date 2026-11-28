import { createFileRoute } from "@tanstack/react-router";
import { Minus, Plus, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NextStep, PageHeading, SectionHeading } from "@/components/workspace/headings";
import { QuoteDetails } from "@/components/workspace/QuoteDetails";
import { calcQuote, diagnose, formatRate, MONITORING_WEEKLY_PRICES, scopeQuoteConfig, toCount } from "@/lib/geo-calc";
import { AI_PLATFORMS } from "@/lib/diagnosis-platforms";
import { CONTENT_MONTH_OPTIONS, LANGUAGE_OPTIONS, PR_OPTIONS, type PrStatus } from "@/lib/geo-data";
import { cloneDefaultQuote, useWorkspace } from "@/lib/workspace-store";
import { displayValue, useLanguage } from "@/lib/i18n";
import { money, serviceLanguages } from "@/lib/service-labels";
import { questionSynthesis } from "@/lib/buyer-research";

export const Route = createFileRoute("/quotation")({
  head: () => ({
    meta: [
      { title: "服务报价 · AI Brand Intelligence Studio" },
      {
        name: "description",
        content: "配置采购场景、语种、AI 模型与监测周期，按模型演示周单价自动计算 GEO 服务报价。",
      },
      { property: "og:title", content: "服务报价 · AI Brand Intelligence Studio" },
      { property: "og:description", content: "按场景 × 语种计算内容费用，按所选 AI 模型周单价与监测周期计算演示监测费用。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: QuotationPage,
});

function Stepper({
  id,
  value,
  label,
  onChange,
}: {
  id: string;
  value: number;
  label: string;
  onChange: (v: number) => void;
}) {
  const { t } = useLanguage();
  return (
    <div className="number-field">
      <Button variant="outline" size="icon" aria-label={t(`减少${label}`, `Decrease ${label}`)} disabled={value <= 0} onClick={() => onChange(Math.max(0, value - 1))}>
        <Minus />
      </Button>
      <Input id={id} type="number" min={0} step={1} value={value} onChange={(e) => onChange(toCount(Number(e.target.value)))} />
      <Button variant="outline" size="icon" aria-label={t(`增加${label}`, `Increase ${label}`)} onClick={() => onChange(value + 1)}>
        <Plus />
      </Button>
    </div>
  );
}

function QuotationPage() {
  const { config: storedConfig, setConfig, monitoring, evidence, profile, researchQuestions } = useWorkspace();
  const config = scopeQuoteConfig(storedConfig);
  const { locale, t } = useLanguage();
  const diag = diagnose(monitoring).overall;
  const rate = (value: number | null) => value === null ? t("暂无有效数据", "No valid data") : formatRate(value);
  const q = calcQuote(config);

  return (
    <>
      <PageHeading
        label="03 · SERVICE PRICING"
        title={t("服务报价", "Service Pricing")}
        description={t("结合品牌问题、买家需求与服务范围配置 GEO 服务，确认交付数量、语言和执行周期，按固定演示价格形成报价并同步至客户方案。", "Configure GEO services around brand challenges, buyer needs and scope, confirm deliverables, languages and timelines, and pass fixed demo pricing into the client proposal.")}
        action={
          <div className="page-actions">
            <Button variant="outline" onClick={() => setConfig(cloneDefaultQuote())}>
              <RotateCcw /> {t("恢复默认", "Restore defaults")}
            </Button>
          </div>
        }
      />
      <SectionHeading title={t("服务范围依据", "Service scope basis")} />
      <div className="mb-8 grid gap-6 border-y border-border py-5 md:grid-cols-2">
        <div>
          <h3 className="mb-3 text-sm font-semibold">{t("品牌问题与目标市场", "Brand context and target market")}</h3>
          <p className="text-sm leading-6 text-muted-foreground">{displayValue(profile.market, locale)} · {displayValue(profile.product, locale)} · {displayValue(profile.audience, locale)}</p>
          <p className="mt-2 text-sm leading-6">{t(`演示品牌提及率 ${rate(diag.brandRate)}；竞品 ${rate(diag.competitorRate)}；品牌引用率 ${rate(diag.brandCitationRate)}。`, `Demo brand mention rate ${rate(diag.brandRate)}; competitor ${rate(diag.competitorRate)}; brand citation rate ${rate(diag.brandCitationRate)}.`)}</p>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold">{t("买家需求与待验证事项", "Buyer needs and pending verification")}</h3>
          <ul className="space-y-2 text-sm leading-6 text-muted-foreground">
            {researchQuestions.filter((q) => q.kind === "buyer-behavior").map((q) => { const summary = questionSynthesis(q, evidence); return <li key={q.id}>{locale === "en" ? q.titleEn ?? q.title : q.title} — {summary.status === "supported" ? t("在关联证据范围内支持", "Supported within cited scope") : t("待补充证据", "Evidence needed")}</li>; })}
          </ul>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">{t(`已登记 ${evidence.filter((e) => e.type === "gap").length} 个证据缺口；服务选择不代表买家行为已经验证。`, `${evidence.filter((e) => e.type === "gap").length} recorded evidence gaps; selecting services does not validate buyer behavior.`)}</p>
        </div>
      </div>
      <SectionHeading title={t("需求配置", "Scope configuration")} extra={<span className="pending-tag">{t("需求草稿", "Draft scope")}</span>} />
      <div className="config-layout">
        <div className="config-form">
          <div>
            <label className="field-label" htmlFor="scenes">
              {t("核心采购场景数量", "Core purchasing scenarios")}
            </label>
            <Stepper id="scenes" label={t("采购场景", "purchasing scenarios")} value={config.scenes} onChange={(scenes) => setConfig({ ...config, scenes })} />
            <p className="field-description">{t("覆盖目标客户的核心采购需求", "Cover core purchasing needs of target buyers")}</p>
          </div>
          <div>
            <span className="field-label">{t("语种", "Service languages")}</span>
            <div className="language-options">
              {LANGUAGE_OPTIONS.map((lang) => (
                <label key={lang}>
                  <input
                    type="checkbox"
                    checked={config.languages.includes(lang)}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        languages: e.target.checked
                          ? LANGUAGE_OPTIONS.filter((l) => l === lang || config.languages.includes(l))
                          : config.languages.filter((l) => l !== lang),
                      })
                    }
                  />
                  {displayValue(lang, locale)}
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="field-label" htmlFor="content-months">
              {t("内容覆盖周期", "Content period")}
            </label>
            <select
              id="content-months"
              value={config.contentMonths}
              onChange={(e) => setConfig({ ...config, contentMonths: Number(e.target.value) })}
            >
              {CONTENT_MONTH_OPTIONS.map((m) => (
                <option key={m} value={m}>
                  {m} {t("个月", "months")}
                </option>
              ))}
            </select>
            <p className="field-description">{t("完成全部核心采购场景及多语言内容建设所需时间，不参与费用计算", "Time to complete scenario and multilingual content; not a billing multiplier")}</p>
          </div>
          <div>
            <span className="field-label">{t("监测 AI 模型", "AI models to monitor")}</span>
            <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label={t("监测 AI 模型", "AI models to monitor")}>
              {AI_PLATFORMS.map((model) => (
                <label key={model.id} className="flex min-w-0 cursor-pointer items-start gap-2 border border-border px-3 py-2">
                  <input
                    type="checkbox"
                    className="mt-1 shrink-0"
                    aria-label={model.name}
                    checked={config.monitoringPlatforms?.includes(model.id) ?? false}
                    onChange={(e) => setConfig({
                      ...config,
                      monitoringPlatforms: e.target.checked
                        ? AI_PLATFORMS.filter((item) => item.id === model.id || config.monitoringPlatforms?.includes(item.id)).map((item) => item.id)
                        : (config.monitoringPlatforms ?? []).filter((id) => id !== model.id),
                    })}
                  />
                  <span className="min-w-0 text-sm wrap-anywhere">
                    <span className="block font-medium">{locale === "zh" && "zhName" in model ? model.zhName : model.name}</span>
                    <span className="text-xs text-muted-foreground">{money(MONITORING_WEEKLY_PRICES[model.id], locale)} / {t("周 · 演示", "week · demo")}</span>
                  </span>
                </label>
              ))}
            </div>
            <p className="field-description">{t("暂定服务演示单价，非模型官方价格。监测费用 = 所选模型周单价之和 × 监测周数；不影响内容费用。", "Provisional demo service rates, not official model prices. Monitoring fee = sum of selected weekly rates × monitoring weeks; content fees are unchanged.")}</p>
            {q.monitoringModels.length === 0 && <p className="mt-2 text-sm text-muted-foreground">{t("未选择 AI 模型，监测费用为 0 元。", "No AI models selected; monitoring fee is CNY 0.")}</p>}
          </div>
          <div>
            <label className="field-label" htmlFor="weeks">
              {t("专项监测周期（周）", "Monitoring period (weeks)")}
            </label>
            <Stepper id="weeks" label={t("监测周期", "monitoring period")} value={config.weeks} onChange={(weeks) => setConfig({ ...config, weeks })} />
          </div>
          <div>
            <label className="field-label" htmlFor="pr">
              {t("PR 服务", "PR service")}
            </label>
            <select id="pr" value={config.pr} onChange={(e) => setConfig({ ...config, pr: e.target.value as PrStatus })}>
              {PR_OPTIONS.map((o) => (
                <option key={o} value={o}>{displayValue(o, locale)}</option>
              ))}
            </select>
          </div>
        </div>
        <aside className="quote-summary">
          <h3>{t("需求摘要", "Scope summary")}</h3>
          <div className="summary-row">
            <span>{t("核心采购场景", "Purchasing scenarios")}</span>
            <strong>{q.scenes} {t("个", "scenarios")}</strong>
          </div>
          <div className="summary-row">
            <span>{t("服务语种", "Service languages")}</span>
            <strong>{serviceLanguages(config, locale)}</strong>
          </div>
          <div className="summary-row">
            <span>{t("监测 AI 模型", "AI models to monitor")}</span>
            <strong className="min-w-0 wrap-anywhere">{q.monitoringModels.map((model) => model.name).join(" / ") || t("未选择", "Not selected")}</strong>
          </div>
          <div className="summary-row">
            <span>{t("监测周单价合计", "Combined weekly rate")}</span>
            <strong>{money(q.monitoringWeeklyPrice, locale)} / {t("周", "week")}</strong>
          </div>
          <div className="summary-row">
            <span>{t("专项监测周期", "Monitoring period")}</span>
            <strong>{q.weeks} {t("周", "weeks")}</strong>
          </div>
          <div className="summary-row">
            <span>{t("内容覆盖周期", "Content period")}</span>
            <strong>{config.contentMonths} {t("个月", "months")}</strong>
          </div>
          <div className="summary-row">
            <span>{t("内容页数", "Content pages")}</span>
            <strong>{q.pages} {t("页", "pages")}</strong>
          </div>
          <div className="summary-row">
            <span>{t("已确认小计", "Confirmed subtotal")}</span>
            <strong className="text-primary">{money(q.subtotal, locale)}</strong>
          </div>
          <div className="summary-row">
            <span>{t("PR 服务", "PR service")}</span>
            <strong>{displayValue(config.pr, locale)}</strong>
          </div>
        </aside>
      </div>

      <section className="quotation-details">
        <SectionHeading title={t("报价明细", "Pricing details")} />
        <QuoteDetails config={config} />
      </section>

      <NextStep to="/proposal" title={t("下一步：客户方案", "Next: Client Proposal")} subtitle={t("将客户现状、调研证据和服务配置汇总为方案草稿。", "Combine client context, research evidence and service scope into a proposal draft.")} />
    </>
  );
}
