import { createFileRoute } from "@tanstack/react-router";
import { RotateCcw, Save } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeading } from "@/components/workspace/headings";
import type { CompanyProfile } from "@/lib/geo-data";
import { cloneDefaultProfile, useWorkspace } from "@/lib/workspace-store";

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

const FIELDS: Array<{ key: keyof CompanyProfile; label: string }> = [
  { key: "company", label: "企业名称" },
  { key: "industry", label: "所属行业" },
  { key: "market", label: "目标市场" },
  { key: "product", label: "核心产品" },
  { key: "audience", label: "目标买家" },
  { key: "brandName", label: "品牌识别名称" },
  { key: "competitorName", label: "主要竞品名称" },
  { key: "owner", label: "项目负责人" },
  { key: "email", label: "联系邮箱" },
];

function SettingsPage() {
  const { profile, setProfile, project, setProject } = useWorkspace();
  const [draft, setDraft] = useState(profile);
  const [name, setName] = useState(project);
  return (
    <>
      <PageHeading
        label="SETTINGS"
        title="企业资料与设置"
        description="企业资料会被客户方案的项目背景、诊断对比和评估指标读取，避免在各模块重复录入。"
      />
      <form
        className="form-section"
        onSubmit={(e): void => {
          e.preventDefault();
          if (!name.trim() || !draft.company.trim()) {
            toast.error("请填写项目名称和企业名称");
            return;
          }
          setProject(name.trim());
          setProfile(draft);
          toast.success("企业资料已保存");
        }}
      >
        <div className="form-grid">
          <div className="field-wide">
            <label className="field-label" htmlFor="s-project">研究项目名称</label>
            <Input id="s-project" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          {FIELDS.map((f) => (
            <div key={f.key} className={f.key === "audience" ? "field-wide" : undefined}>
              <label className="field-label" htmlFor={`s-${f.key}`}>{f.label}</label>
              <Input id={`s-${f.key}`} value={draft[f.key]} onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })} />
            </div>
          ))}
        </div>
        <div className="form-actions">
          <Button type="button" variant="outline" onClick={() => setDraft(cloneDefaultProfile())}>
            <RotateCcw /> 恢复演示资料
          </Button>
          <Button type="submit">
            <Save /> 保存资料
          </Button>
        </div>
      </form>
    </>
  );
}
