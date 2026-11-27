import { calcQuote, formatYuan } from "@/lib/geo-calc";
import type { QuoteConfig } from "@/lib/geo-data";

/** One price table for the quotation page, so amounts never diverge from the proposal budget. */
export function QuoteDetails({ config }: { config: QuoteConfig }) {
  const q = calcQuote(config);
  return (
    <>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>服务项目</th>
              <th>配置 / 数量</th>
              <th>单价</th>
              <th>金额</th>
            </tr>
          </thead>
          <tbody>
            {q.lines.length === 0 && (
              <tr>
                <td colSpan={4}>尚未选择服务项目</td>
              </tr>
            )}
            {q.lines.map((l) => (
              <tr key={l.key}>
                <td>{l.name}</td>
                <td>
                  {l.detail}
                  {l.key === "content" && ` = ${l.quantity} 页`}
                </td>
                <td>
                  {formatYuan(l.unitPrice)} / {l.unit}
                </td>
                <td data-testid={`${l.key}-fee`}>{formatYuan(l.amount)}</td>
              </tr>
            ))}
            <tr>
              <td>PR 服务</td>
              <td>{config.pr}</td>
              <td>待确认</td>
              <td>{config.pr === "不包含" ? "—" : "待确认"}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={3}>已确认小计</td>
              <td className="highlight" data-testid="subtotal">
                {formatYuan(q.subtotal)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="table-footnote">
        内容覆盖周期：{config.contentMonths} 个月（不参与计费）。PR 金额待确认，不计入已确认小计。演示价格，人民币不含税。
      </p>
    </>
  );
}
