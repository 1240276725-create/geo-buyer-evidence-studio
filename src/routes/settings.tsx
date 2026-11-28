import { createFileRoute } from "@tanstack/react-router";
import { RotateCcw, Save } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeading } from "@/components/workspace/headings";
import type { CompanyProfile } from "@/lib/geo-data";
import { cloneDefaultProfile, useWorkspace } from "@/lib/workspace-store";
import { useLanguage } from "@/lib/i18n";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [
    { title: "企业资料与设置 · AI Brand Intelligence Studio" },
    { name: "description", content: "管理研究项目与企业资料，为品牌诊断和客户方案提供统一信息。" },
    { property: "og:title", content: "企业资料与设置 · AI Brand Intelligence Studio" },
    { property: "og:description", content: "统一管理企业、目标市场、买家与品牌资料。" },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: SettingsPage,
});

const FIELDS: Array<{ key: keyof CompanyProfile; label: string; en: string }> = [
  { key: "company", label: "企业名称", en: "Company name" },
  { key: "industry", label: "所属行业", en: "Industry" },
  { key: "market", label: "目标市场", en: "Target market" },
  { key: "product", label: "核心产品", en: "Core product" },
  { key: "audience", label: "目标买家", en: "Target buyers" },
  { key: "brandName", label: "品牌识别名称", en: "Brand recognition name" },
  { key: "competitorName", label: "主要竞品名称", en: "Primary competitor" },
  { key: "owner", label: "项目负责人", en: "Project owner" },
  { key: "email", label: "联系邮箱", en: "Contact email" },
];

function SettingsPage() {
  const { t } = useLanguage();
  const { profile, setProfile, project, setProject } = useWorkspace();
  const [draft, setDraft] = useState(profile);
  const [name, setName] = useState(project);
  return (
    <>
      <PageHeading
        label="SETTINGS"
        title={t("企业资料与设置", "Company Profile & Settings")}
        description={t("企业资料会被客户方案的项目背景、诊断对比和评估指标读取，避免在各模块重复录入。", "Company information is shared with proposal background, diagnosis comparisons and evaluation metrics, without repeated entry.")}
      />
      <form
        className="form-section"
        onSubmit={(e): void => {
          e.preventDefault();
          if (!name.trim() || !draft.company.trim()) {
            toast.error(t("请填写项目名称和企业名称", "Enter a project and company name"));
            return;
          }
          setProject(name.trim());
          setProfile(draft);
          toast.success(t("企业资料已保存", "Company profile saved"));
        }}
      >
        <div className="form-grid">
          <div className="field-wide">
            <label className="field-label" htmlFor="s-project">{t("研究项目名称", "Research project name")}</label>
            <Input id="s-project" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          {FIELDS.map((f) => (
            <div key={f.key} className={f.key === "audience" ? "field-wide" : undefined}>
              <label className="field-label" htmlFor={`s-${f.key}`}>{t(f.label, f.en)}</label>
              <Input id={`s-${f.key}`} value={draft[f.key]} onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })} />
            </div>
          ))}
        </div>
        <div className="form-actions">
          <Button type="button" variant="outline" onClick={() => setDraft(cloneDefaultProfile())}>
            <RotateCcw /> {t("恢复演示资料", "Restore demo profile")}
          </Button>
          <Button type="submit">
            <Save /> {t("保存资料", "Save profile")}
          </Button>
        </div>
      </form>
    </>
  );
}
