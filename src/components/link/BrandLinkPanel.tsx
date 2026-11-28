import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, RefreshCw } from "lucide-react";
import { useEffect } from "react";
import { toast } from "sonner";
import { linkedCandidates, linkedReviews } from "@/lib/consumer-calc";

import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/workspace/headings";
import { useConsumer } from "@/lib/consumer-store";
import { briefSignature, buildBrief, LINK_EVIDENCE_PREFIX, linkProjectId, type LinkStatus } from "@/lib/dual-link";
import { useDualLink } from "@/lib/dual-link-store";
import { buildResearchClaims, diagnose } from "@/lib/geo-calc";
import { useLanguage } from "@/lib/i18n";
import { useWorkspace } from "@/lib/workspace-store";

export function useLinkStatus(): { status: LinkStatus; stale: boolean; mismatch: boolean } {
  const { brief, results, returnedAt } = useDualLink();
  const ws = useWorkspace();
  const draft = currentBriefInput(ws);
  const stale = !!brief && brief.signature !== briefSignature(draft);
  const mismatch = !!brief && brief.projectId !== draft.projectId;
  if (!brief || stale) return { status: "pending", stale, mismatch };
  if (returnedAt) return { status: "returned", stale, mismatch };
  if (results.length) return { status: "verifying", stale, mismatch };
  return { status: "synced", stale, mismatch };
}

function currentBriefInput(ws: ReturnType<typeof useWorkspace>) {
  const b = buildBrief({
    project: ws.project,
    brand: ws.profile.brandName,
    product: ws.profile.product,
    industry: ws.profile.industry,
    market: ws.profile.market,
    competitors: ws.reportCompetitors.map((c) => c.name),
    questions: ws.researchQuestions,
    samples: ws.answerSamples,
    issues: buildResearchClaims(diagnose(ws.monitoring)).map((c) => c.title),
    now: "",
  });
  const { syncedAt: _s, signature: _g, ...rest } = b;
  return rest;
}

export const STATUS_LABEL: Record<LinkStatus, [string, string]> = {
  pending: ["待同步", "Pending sync"],
  synced: ["已同步", "Synced"],
  verifying: ["待验证", "Awaiting verification"],
  returned: ["已回传", "Returned"],
};

export function StatusChip({ status }: { status: LinkStatus }) {
  const { t } = useLanguage();
  const [zh, en] = STATUS_LABEL[status];
  return <span className="small-tag" data-testid="link-status">{t(zh, en)}</span>;
}

/** Builds the brief from the shared workspace and turns it into structured consumer research input. */
export function useApplyBrief() {
  const ws = useWorkspace();
  const { setBrief, setResults, setReturnedAt } = useDualLink();
  const c = useConsumer();
  return () => {
    const b = buildBrief({ ...currentBriefInput(ws), project: ws.project, questions: ws.researchQuestions, samples: ws.answerSamples, now: new Date().toISOString() });
    setBrief(b);
    setResults([]);
    setReturnedAt("");
    const next = { ...c.needs, mustHave: [...c.needs.mustHave], category: `${b.product} · ${b.market}`, scenario: `${b.industry}采购：比较 ${[b.brand, ...b.competitors].join("、")}` };
    c.setNeeds(next);
    c.setSyncedNeeds({ ...next, mustHave: [...next.mustHave] });
    const products = linkedCandidates(b, c.products);
    c.setProducts(products);
    c.setReviews(linkedReviews(products, c.reviews));
  };
}

/** Keeps the C side current: when the same B project changes (competitors, questions, answers), re-apply automatically. */
export function LinkAutoSync() {
  const { brief } = useDualLink();
  const { stale, mismatch } = useLinkStatus();
  const apply = useApplyBrief();
  useEffect(() => {
    if (brief && stale && !mismatch) apply();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brief, stale, mismatch]);
  return null;
}

/** B-side: send the current brand research object to the buyer (C) side and show returned evidence. */
export function BrandLinkPanel() {
  const ws = useWorkspace();
  const { brief, returnedAt } = useDualLink();
  const apply = useApplyBrief();
  const { t } = useLanguage();
  const { status } = useLinkStatus();
  const returned = ws.evidence.filter((e) => e.id.startsWith(LINK_EVIDENCE_PREFIX));

  const sync = () => {
    apply();
    toast.success(t("已同步至买家研究", "Synced to buyer research"));
  };

  return (
    <section className="mt-6 rounded-xl border border-border bg-card p-5" aria-label={t("双端联动", "B2B–consumer link")}>
      <SectionHeading
        title={t("双端联动：同步至买家研究", "Link: sync to buyer research")}
        subtitle={t("将品牌、产品、竞品、目标市场、诊断问题和待验证买家问题传递到 C 端（演示）", "Send brand, product, competitors, market, diagnosis issues and buyer questions to the consumer side (demo)")}
        extra={
          <div className="flex flex-wrap items-center gap-2">
            <StatusChip status={status} />
            <Button onClick={sync} disabled={status !== "pending"}>
              {status === "pending" ? (brief ? <RefreshCw /> : <ArrowRight />) : <Check />}
              {status === "pending" ? (brief ? t("重新同步至买家研究", "Re-sync to buyer research") : t("同步至买家研究", "Sync to buyer research")) : t("已同步至买家研究", "Synced to buyer research")}
            </Button>
          </div>
        }
      />
      <ul className="space-y-1 text-sm leading-6">
        <li>{t("研究项目", "Project")}：{linkProjectId(ws.project, ws.profile.brandName)}</li>
        <li>{t("品牌 / 产品", "Brand / product")}：{ws.profile.brandName} · {ws.profile.product}（{ws.profile.industry} · {ws.profile.market}）</li>
        <li>{t("竞品", "Competitors")}：{ws.reportCompetitors.map((c) => c.name).join("、")}</li>
        <li>{t("待验证问题", "Questions to verify")}：{ws.researchQuestions.length}</li>
      </ul>
      {brief && status === "pending" && <p className="mt-2 text-sm text-muted-foreground" role="status">{t("诊断或研究对象已变化，需要重新同步。", "Research object changed; sync again.")}</p>}
      {returnedAt && returned.length > 0 && (
        <div className="mt-3 text-sm" role="status">
          <strong>{t("C 端回传证据", "Evidence returned from consumer side")}：{returned.length}</strong>
          <span className="text-muted-foreground">（{t("直接", "direct")} {returned.filter((e) => e.type === "direct").length} · {t("间接", "indirect")} {returned.filter((e) => e.type === "indirect").length} · {t("缺口", "gaps")} {returned.filter((e) => e.type === "gap").length}）</span>
          <ul className="mt-1 list-disc pl-5">{returned.map((e) => <li key={e.id}>{e.title} — {e.conclusion}</li>)}</ul>
        </div>
      )}
      {status !== "pending" && !returnedAt && (
        <Button variant="outline" className="mt-3" asChild><Link to="/consumer">{t("进入 C 端观察买家搜索", "Open consumer-side buyer search")} <ArrowRight /></Link></Button>
      )}
    </section>
  );
}
