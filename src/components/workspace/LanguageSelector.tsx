import { Languages } from "lucide-react";
import { LOCALES, useLanguage } from "@/lib/i18n";
export function LanguageSelector() {
  const { locale, setLocale, t } = useLanguage();
  return (
    <label className="language-selector">
      <Languages size={16} aria-hidden="true" />
      <select
        aria-label={t("界面语言", "Interface language")}
        value={locale}
        onChange={(e) => {
          const next = LOCALES.find((item) => item.id === e.target.value);
          if (next) setLocale(next.id);
        }}
      >
        {LOCALES.map((item) => (
          <option key={item.id} value={item.id}>
            {item.label}
          </option>
        ))}
      </select>
    </label>
  );
}
