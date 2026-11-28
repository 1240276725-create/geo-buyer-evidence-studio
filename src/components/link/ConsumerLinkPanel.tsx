import { Link } from "@tanstack/react-router";
import { Search, Undo2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/workspace/headings";
import { feedbackToEvidence, mergeReturnedEvidence, simulateBuyerSearch } from "@/lib/dual-link";
import { useDualLink } from "@/lib/dual-link-store";
import { useLanguage } from "@/lib/i18n";
import { useWorkspace } from "@/lib/workspace-store";
import { StatusChip, useLinkStatus } from "./BrandLinkPanel";

const yes = (v: boolean, t: (a: string, b: string) => string) => (v ? t("是", "Yes") : t("否", "No"));

/** C-side: observe simulated buyer AI search for the synced brand and return results to B. */
export function ConsumerLinkPanel() {
  const { brief, results, setResults, setReturnedAt } = useDualLink();
  const { evidence, setEvidence } = useWorkspace();
  const { status, mismatch } = useLinkStatus();
  const { t } = useLanguage();

  if (!brief)
    return (
      <section className="mb-6 rounded-xl border border-border bg-card p-5">
        <SectionHeading title={t("来自 B 端的研究对象", "Research object from brand side")} extra={<StatusChip status="pending" />} />
        <p className="text-sm text-muted-foreground">{t("尚未同步。请在 B 端数据诊断或买家调研点击「同步至买家研究」。", "Not synced yet. Click “Sync to buyer research” in Data Diagnosis or Buyer Research.")}</p>
        <Button variant="outline" className="mt-3" asChild><Link to="/diagnosis">{t("前往数据诊断", "Go to Data Diagnosis")}</Link></Button>
      </section>
    );

  const run = () => { setResults(simulateBuyerSearch(brief)); setReturnedAt(""); };
  const giveBack = () => {
    setEvidence(mergeReturnedEvidence(evidence, feedbackToEvidence(brief, results, new Date().toISOString())));
    setReturnedAt(new Date().toISOString());
    toast.success(t("已回传至 B 端买家调研", "Returned to brand-side buyer research"));
  };
  const platforms = [...new Set(results.map((r) => r.platform))];

  return (
    <section className="mb-6 rounded-xl border border-border bg-card p-5" aria-label={t("买家 AI 搜索场景", "Buyer AI search scenarios")}>
      <SectionHeading
        title={t("来自 B 端的研究对象", "Research object from brand side")}
        subtitle={t("演示：围绕同一品牌与产品模拟买家 AI 搜索，未调用真实 AI 平台", "Demo: simulated buyer AI search for the same brand and product; no live AI platforms")}
        extra={<StatusChip status={status} />}
      />
      <ul className="space-y-1 text-sm leading-6">
        <li>{t("研究项目", "Project")}：{brief.projectId}</li>
        <li>{t("品牌 / 产品", "Brand / product")}：{brief.brand} · {brief.product}（{brief.industry} · {brief.market}）</li>
        <li>{t("竞品", "Competitors")}：{brief.competitors.join("、")}</li>
        <li>{t("诊断发现的问题", "Diagnosis issues")}：{brief.issues.join("；")}</li>
        <li>{t("待验证买家问题", "Buyer questions to verify")}：{brief.questions.map((q) => q.title).join("；")}</li>
      </ul>
      {mismatch && <p className="mt-2 text-sm text-destructive" role="alert">{t("B 端当前项目已切换，与此研究对象不一致，不能回传。请在 B 端重新同步。", "The brand-side project changed; results cannot be returned. Re-sync from the brand side.")}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button onClick={run}><Search />{results.length ? t("重新模拟买家搜索", "Re-run buyer search") : t("模拟买家 AI 搜索", "Simulate buyer AI search")}</Button>
        <Button variant="outline" onClick={giveBack} disabled={!results.length || mismatch || status === "returned"}><Undo2 />{status === "returned" ? t("已回传至 B 端", "Returned to brand side") : t("回传至 B 端", "Return to brand side")}</Button>
        {status === "returned" && <Button variant="ghost" asChild><Link to="/research">{t("查看 B 端买家调研", "View brand-side buyer research")}</Link></Button>}
      </div>
      {platforms.map((p) => {
        const rs = results.filter((r) => r.platform === p);
        return (
          <div key={p} className="mt-4">
            <h3 className="font-semibold">{p}（{t("提及", "mentioned")} {rs.filter((r) => r.brandMentioned).length}/{rs.length} · {t("推荐", "recommended")} {rs.filter((r) => r.brandRecommended).length} · {t("引用", "cited")} {rs.filter((r) => r.brandCited).length} · {t("竞品出现", "competitor")} {rs.filter((r) => r.competitorMentioned).length}）</h3>
            <div className="table-wrap mt-2 overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr><th className="text-left">{t("买家问题", "Buyer question")}</th><th className="text-left">{t("AI 回答（模拟）", "AI answer (demo)")}</th><th>{t("推荐", "Rec.")}</th><th>{t("竞品", "Comp.")}</th><th className="text-left">{t("引用来源", "Cited source")}</th></tr></thead>
                <tbody>{rs.map((r) => <tr key={r.id}><td>{r.question}</td><td>{r.answer}</td><td>{yes(r.brandRecommended, t)}</td><td>{yes(r.competitorMentioned, t)}</td><td>{r.citedSource}</td></tr>)}</tbody>
              </table>
            </div>
          </div>
        );
      })}
    </section>
  );
}
