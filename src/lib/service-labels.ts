import { SERVICE_CATALOG, type QuoteConfig, type QuoteServiceKey } from "./geo-data";
import { displayValue, type Locale } from "./i18n";
import { quoteMonitoringModels, type QuoteLine } from "./geo-calc";

const EN: Record<QuoteServiceKey, { name: string; description: string; delivery: string; acceptance: string; duration: string; unit: string }> = {
  diagnosis: { name: "GEO Brand Diagnosis", description: "Establish a cross-platform baseline with consistent questions, sampling and brand recognition rules.", delivery: "Brand AI search diagnosis report", acceptance: "Original questions, answer samples, counting rules and issue list", duration: "1 week", unit: "project" },
  knowledge: { name: "Brand Knowledge Base", description: "Organize verified brand facts, product documentation and citable information sources.", delivery: "Structured brand knowledge base", acceptance: "Sources, owners and update dates for core facts", duration: "2 weeks", unit: "set" },
  content: { name: "GEO Content Optimization", description: "Create verifiable buyer content for agreed purchasing scenarios and languages.", delivery: "Content pages by scenario and language", acceptance: "A defined scenario, language and review record for every page", duration: "Selected content period", unit: "page" },
  thirdParty: { name: "Third-party Content", description: "Add independent supporting material and citable sources; buyer evidence still requires verification.", delivery: "Third-party topical content", acceptance: "Agreed publication location, URL and review record per article", duration: "4 weeks", unit: "article" },
  monitoring: { name: "AI Search Monitoring", description: "Track mentions, recommendations and citations using a consistent question set.", delivery: "Platform monitoring records and periodic reports", acceptance: "Questions, answers, sample times and failed records retained", duration: "Selected monitoring weeks", unit: "week" },
};

export function servicePresentation(key: QuoteServiceKey, locale: Locale) {
  const service = SERVICE_CATALOG.find((item) => item.key === key);
  if (!service) throw new Error("Unknown service");
  return locale === "en" ? { ...service, ...EN[key] } : service;
}

export function quoteLineDetail(line: QuoteLine, config: QuoteConfig, locale: Locale): string {
  if (line.key === "monitoring") {
    const models = quoteMonitoringModels(config);
    if (!models.length) return locale === "en" ? "No AI models selected · monitoring fee CNY 0" : "未选择 AI 模型 · 监测费用 0 元";
    return models.map((model) => `${model.name}：${money(model.weeklyPrice, locale)} / ${locale === "en" ? "week" : "周"} × ${line.quantity} ${locale === "en" ? "weeks" : "周"} = ${money(model.amount, locale)}`).join(locale === "en" ? "; " : "；");
  }
  if (locale === "zh") return line.detail;
  if (line.key === "content") return `${config.scenes} scenarios × ${new Set(config.languages).size} languages`;
  return `${line.quantity} ${servicePresentation(line.key, locale).unit}`;
}

export function money(value: number, locale: Locale) {
  return locale === "en" ? `CNY ${value.toLocaleString("en-US")}` : `${value.toLocaleString("zh-CN")} 元`;
}

export function serviceLanguages(config: QuoteConfig, locale: Locale) {
  return config.languages.map((value) => displayValue(value, locale)).join(locale === "en" ? ", " : "、") || (locale === "en" ? "Not selected" : "未选择");
}