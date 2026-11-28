import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
export const LOCALES = [
  { id: "zh", label: "简体中文" },
  { id: "en", label: "English" },
] as const;
export type Locale = (typeof LOCALES)[number]["id"];
// Extend this catalogue and the content dictionaries together when adding a language.
const LanguageContext = createContext<{
  locale: Locale;
  setLocale: (locale: Locale) => void;
} | null>(null);
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>("zh");
  useEffect(() => {
    document.documentElement.lang = locale === "zh" ? "zh-CN" : "en";
  }, [locale]);
  return (
    <LanguageContext.Provider value={{ locale, setLocale }}>{children}</LanguageContext.Provider>
  );
}
export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("LanguageProvider missing");
  return { ...value, t: (zh: string, en: string) => (value.locale === "zh" ? zh : en) };
}
export const DEFAULT_VALUE_LABELS: Record<string, string> = {
  本品牌: "Your brand",
  "竞品 A": "Competitor A",
  美国: "United States",
  集装箱篷房: "Container shelters",
  "集装箱篷房 · 美国市场": "Container shelters · US market",
  整体监测样本: "Overall sample",
  "示例工业品牌（演示）": "Example industrial brand (demo)",
  工业设备: "Industrial equipment",
  "工厂、仓库、设备租赁公司采购负责人": "Procurement managers at factories, warehouses and equipment rental companies",
  英语: "English",
  西班牙语: "Spanish",
  法语: "French",
  德语: "German",
  待确认: "To be confirmed",
  包含: "Included",
  不包含: "Not included",
  待补充证据: "Evidence needed",
  待核实: "Unverified",
  "2025年10月": "October 2025",
  "2026-11-27 · 演示录入": "2026-11-27 · demo entry",
  "2063 名美国高级管理人员及 B2B 采购决策参与者": "2,063 US senior executives and B2B purchase decision participants",
  "报告披露，60% 的受访 B2B 买家在购买商业产品或服务过程中使用 AI 工具。": "The report states that 60% of surveyed B2B buyers use AI tools when purchasing business products or services.",
  "60% 的受访 B2B 买家在购买商业产品或服务过程中使用 AI 工具。": "60% of surveyed B2B buyers use AI tools when purchasing business products or services.",
  "可辅助支持一般 B2B 买家使用 AI 的判断，但样本未按目标年龄和行业拆分。": "Supports general B2B AI usage as auxiliary evidence, but the sample is not segmented by target age or industry.",
  "美国 B2B 采购过程中已经出现 AI 工具的使用行为。": "AI tool usage is already present in US B2B purchasing.",
  "不能直接证明 40–60 岁集装箱篷房、仓库及设备租赁行业采购负责人使用 AI 寻找供应商，也不能证明任何品牌的 AI 提及率或推荐率。": "Does not directly prove that procurement managers aged 40–60 in container shelters, warehouses or equipment rental use AI to find suppliers, nor any brand’s AI mention or recommendation rates.",
  "目标年龄人群（40–60 岁）的 AI 使用情况": "AI usage among the target age group (40–60)",
  "40–60 岁美国工厂、仓库及设备租赁公司采购负责人": "US procurement managers aged 40–60 at factories, warehouses and equipment rental companies",
  "现有研究未按年龄拆分。": "The existing study is not segmented by age.",
  "无法判断目标年龄段的 AI 使用比例。": "The AI usage rate of the target age group cannot be determined.",
  "集装箱篷房、仓库及设备租赁行业采购人员的 AI 使用情况": "AI usage among procurement staff in container shelters, warehouses and equipment rental",
  "集装箱篷房、仓库及设备租赁行业采购人员": "Procurement staff in container shelters, warehouses and equipment rental",
  "现有研究覆盖企业服务、SaaS、零售等行业，未覆盖目标行业。": "The study covers business services, SaaS and retail, not the target industries.",
  "目标行业采购行为仍待验证。": "Purchasing behavior in the target industries remains unverified.",
  "目标人群是否实际使用 ChatGPT 或 Google AI 寻找供应商": "Do target buyers actually use ChatGPT or Google AI to find suppliers?",
  "美国工厂、仓库及设备租赁公司采购负责人": "US procurement managers at factories, warehouses and equipment rental companies",
  "缺少目标人群实际搜索、筛选供应商的行为数据。": "Behavioral data on target buyers actually finding and shortlisting suppliers is missing.",
  "需要访谈、公开讨论或带采样记录的原始 AI 搜索回答。": "Buyer interviews, public discussions or original AI search answers with sampling records are needed.",
};
export function displayValue(value: string, locale: Locale) {
  return locale === "en" ? (DEFAULT_VALUE_LABELS[value] ?? value) : value;
}
