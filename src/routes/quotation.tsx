import { createFileRoute } from "@tanstack/react-router";
import { Minus, Plus, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NextStep, PageHeading, SectionHeading } from "@/components/workspace/headings";
import { QuoteDetails } from "@/components/workspace/QuoteDetails";
import { calcQuote, diagnose, formatRate, recommendServices, toCount } from "@/lib/geo-calc";
import { CONTENT_MONTH_OPTIONS, LANGUAGE_OPTIONS, PR_OPTIONS, SERVICE_CATALOG, type PrStatus, type QuoteServiceKey } from "@/lib/geo-data";
import { cloneDefaultQuote, useWorkspace } from "@/lib/workspace-store";
import { displayValue, useLanguage } from "@/lib/i18n";
import { money, servicePresentation, serviceLanguages } from "@/lib/service-labels";
import { questionSynthesis } from "@/lib/buyer-research";

export const Route = createFileRoute("/quotation")({
  head: () => ({
    meta: [
      { title: "服务报价 · AI Brand Intelligence Studio" },
      {
        name: "description",
        content: "配置采购场景、语种、内容覆盖周期与监测周期，自动计算 GEO 服务报价。",
      },
      { property: "og:title", content: "服务报价 · AI Brand Intelligence Studio" },
      { property: "og:description", content: "按场景 × 语种自动计算内容页数、内容费用与监测费用。" },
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
  const { config, setConfig, monitoring, evidence, profile, researchQuestions } = useWorkspace();
  const { locale, t } = useLanguage();
  const diag = diagnose(monitoring).overall;
  const rate = (value: number | null) => value === null ? t("暂无有效数据", "No valid data") : formatRate(value);
  const q = calcQuote(config);
  const recs = recommendServices(monitoring, evidence, config);
  const toggle = (key: QuoteServiceKey, on: boolean) =>
    setConfig({
      ...config,
      selectedServices: on
        ? SERVICE_CATALOG.map((s) => s.key).filter((k) => k === key || config.selectedServices.includes(k))
        : config.selectedServices.filter((k) => k !== key),
    });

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

      <SectionHeading title={t("服务产品库", "Service catalogue")} subtitle={t("勾选服务项目；推荐理由来自前两个模块的结果", "Select services; recommendations reflect diagnosis and research")} extra={<span className="pending-tag">{t("演示价格", "Demo prices")}</span>} />
      <div className="service-grid">
        {SERVICE_CATALOG.map((item) => {
          const s = servicePresentation(item.key, locale);
          const on = config.selectedServices.includes(s.key);
          const rec = recs.find((r) => r.key === s.key);
          const line = q.lines.find((l) => l.key === s.key);
          const qtyKey: keyof typeof config.serviceQuantities | null =
            s.key === "diagnosis" || s.key === "knowledge" || s.key === "thirdParty" ? s.key : null;
          return (
            <article className={`service-card ${on ? "is-selected" : ""}`} key={s.key} data-testid={`service-${s.key}`}>
              <label className="service-head">
                <input type="checkbox" checked={on} onChange={(e) => toggle(s.key, e.target.checked)} aria-label={t(`选择${s.name}`, `Select ${s.name}`)} />
                <strong>{s.name}</strong>
                {rec && <span className="status-badge supported">{t("推荐", "Recommended")}</span>}
              </label>
              <p>{s.description}</p>
              {rec && <p className="service-reason">{locale === "zh" ? rec.reason : ({ diagnosis: "Brand performance gaps or data issues call for a consistent diagnosis baseline.", knowledge: "Citation gaps suggest missing verified brand facts and information sources.", content: `${q.scenes} purchasing scenarios can inform scenario content planning.`, thirdParty: "Research has evidence gaps; third-party material is auxiliary and does not resolve them by itself.", monitoring: `${q.weeks} monitoring weeks enable repeat measurement using consistent rules.` }[s.key])}</p>}
              <dl className="service-kv">
                <dt>{t("交付", "Deliverables")}</dt><dd>{s.delivery}</dd>
                <dt>{t("验收", "Acceptance")}</dt><dd>{s.acceptance}</dd>
                <dt>{t("周期", "Timeline")}</dt><dd>{s.duration}</dd>
                <dt>{t("单价", "Unit price")}</dt><dd>{money(s.unitPrice, locale)} / {s.unit}</dd>
              </dl>
              {qtyKey ? (
                <div className="service-qty">
                  <span className="field-label">{t("数量", "Quantity")}（{s.unit}）</span>
                  <Stepper
                    id={`qty-${s.key}`}
                    label={t(`${s.name}数量`, `${s.name} quantity`)}
                    value={config.serviceQuantities[qtyKey]}
                    onChange={(v) => setConfig({ ...config, serviceQuantities: { ...config.serviceQuantities, [qtyKey]: v } })}
                  />
                </div>
              ) : (
                <p className="field-description">{t(`数量由上方${s.key === "content" ? "场景 × 语种" : "监测周期"}决定`, `Quantity follows ${s.key === "content" ? "scenarios × languages" : "monitoring weeks"} above`)}</p>
              )}
              <div className="service-total">
                <span>{on ? t("小计", "Subtotal") : t("未选择", "Not selected")}</span>
                <strong>{line ? money(line.amount, locale) : "—"}</strong>
              </div>
            </article>
          );
        })}
      </div>

      <section className="quotation-details">
        <SectionHeading title={t("报价明细", "Pricing details")} />
        <QuoteDetails config={config} />
      </section>

      <NextStep to="/proposal" title={t("下一步：客户方案", "Next: Client Proposal")} subtitle={t("将客户现状、调研证据和服务配置汇总为方案草稿。", "Combine client context, research evidence and service scope into a proposal draft.")} />
    </>
  );
}
