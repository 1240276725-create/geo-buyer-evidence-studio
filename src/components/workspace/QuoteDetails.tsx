import { calcQuote, scopeQuoteConfig } from "@/lib/geo-calc";
import type { QuoteConfig } from "@/lib/geo-data";
import { displayValue, useLanguage } from "@/lib/i18n";
import { money, quoteLineDetail, servicePresentation } from "@/lib/service-labels";

/** One price table for the quotation page, so amounts never diverge from the proposal budget. */
export function QuoteDetails({ config }: { config: QuoteConfig }) {
  const q = calcQuote(scopeQuoteConfig(config));
  const { locale, t } = useLanguage();
  return (
    <>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>{t("服务项目", "Service")}</th>
              <th>{t("配置 / 数量", "Configuration / quantity")}</th>
              <th>{t("单价", "Unit price")}</th>
              <th>{t("金额", "Amount")}</th>
            </tr>
          </thead>
          <tbody>
            {q.lines.length === 0 && (
              <tr>
                <td colSpan={4}>{t("尚未选择服务项目", "No services selected")}</td>
              </tr>
            )}
            {q.lines.map((l) => (
              <tr key={l.key}>
                <td>{servicePresentation(l.key, locale).name}</td>
                <td>
                  {quoteLineDetail(l, config, locale)}
                  {l.key === "content" && ` = ${l.quantity} ${t("页", "pages")}`}
                </td>
                <td>
                  {money(l.unitPrice, locale)} / {servicePresentation(l.key, locale).unit}
                </td>
                <td data-testid={`${l.key}-fee`}>{money(l.amount, locale)}</td>
              </tr>
            ))}
            <tr>
              <td>{t("PR 服务", "PR service")}</td>
              <td>{displayValue(config.pr, locale)}</td>
              <td>{t("待确认", "To be confirmed")}</td>
              <td>{config.pr === "不包含" ? "—" : t("待确认", "To be confirmed")}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={3}>{t("已确认小计", "Confirmed subtotal")}</td>
              <td className="highlight" data-testid="subtotal">
                {money(q.subtotal, locale)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="table-footnote">
        {t(`内容覆盖周期：${config.contentMonths} 个月（不参与计费）。监测费按所选模型周单价之和 × 周数计算。PR 金额待确认，不计入已确认小计。暂定服务演示价格，非模型官方价格，人民币不含税。`, `Content period: ${config.contentMonths} months (not a billing multiplier). Monitoring fee is the sum of selected model weekly rates × weeks. PR pricing is pending and excluded from the confirmed subtotal. Provisional demo service prices, not official model prices, in CNY excluding tax.`)}
      </p>
    </>
  );
}
