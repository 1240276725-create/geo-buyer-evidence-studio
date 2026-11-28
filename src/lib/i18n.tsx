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
};
export function displayValue(value: string, locale: Locale) {
  return locale === "en" ? (DEFAULT_VALUE_LABELS[value] ?? value) : value;
}
