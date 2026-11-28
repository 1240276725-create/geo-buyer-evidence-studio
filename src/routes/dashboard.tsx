import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BarChart3, FileText, Settings, Users, Wallet } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PageHeading, SectionHeading } from "@/components/workspace/headings";
import { displayValue, useLanguage } from "@/lib/i18n";
import { useWorkspace } from "@/lib/workspace-store";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "项目总览 · AI Brand Intelligence Studio" },
      { name: "description", content: "通过数据诊断、买家调研、服务报价和客户方案生成，完成从客户研究到商业提案的 GEO 客户服务流程。" },
      { property: "og:title", content: "项目总览 · AI Brand Intelligence Studio" },
      { property: "og:description", content: "从品牌诊断、买家需求研究到服务定价与客户方案，四步完成 GEO 客户服务流程。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const { project } = useWorkspace();
  const { locale, t } = useLanguage();

  const modules = [
    {
      to: "/diagnosis" as const,
      icon: BarChart3,
      name: t("数据诊断", "Data Diagnosis"),
      description: t(
        "分析品牌在主流 AI 平台中的表现，识别曝光、提及与竞争情况。",
        "Analyze brand performance across major AI platforms to understand visibility, mentions and competition.",
      ),
    },
    {
      to: "/research" as const,
      icon: Users,
      name: t("买家调研", "Buyer Research"),
      description: t(
        "围绕品牌问题研究目标买家的需求与决策行为，通过证据分析形成结论。",
        "Investigate target buyers’ needs and decision behavior around brand questions, drawing conclusions from evidence.",
      ),
    },
    {
      to: "/quotation" as const,
      icon: Wallet,
      name: t("服务报价", "Service Pricing"),
      description: t(
        "结合品牌问题、买家需求与服务范围，确定 GEO 服务内容和报价。",
        "Define GEO services and pricing based on brand challenges, buyer needs and the scope of work.",
      ),
    },
    {
      to: "/proposal" as const,
      icon: FileText,
      name: t("客户方案生成", "Client Proposal"),
      description: t(
        "整合诊断结果、买家调研与服务报价，生成完整的客户服务方案。",
        "Combine diagnosis results, buyer research and service pricing into a complete client proposal.",
      ),
    },
  ];

  return (
    <>
      <PageHeading
        label={t("客户服务工作台", "CLIENT SERVICE WORKSPACE")}
        title={t("项目总览", "Project Overview")}
        description={t(
          "通过数据诊断、买家调研、服务报价和方案生成，帮助 GEO 服务团队完成从客户研究到商业提案的完整流程。",
          "Help GEO service teams complete the journey from client research to a commercial proposal through data diagnosis, buyer research, service pricing and proposal generation.",
        )}
        action={
          <Button variant="outline" asChild>
            <Link to="/settings">
              <Settings /> {t("企业资料与设置", "Company Profile & Settings")}
            </Link>
          </Button>
        }
      />
      <div className="mb-8 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
        <span className="text-muted-foreground">{t("当前项目", "Current project")}</span>
        <strong className="min-w-0 break-words font-medium">{displayValue(project, locale)}</strong>
      </div>

      <SectionHeading title={t("客户服务流程", "Client service workflow")} />
      <ol className="grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 xl:grid-cols-4">
        {modules.map((m, index) => (
          <li key={m.to} className="flex min-w-0 flex-col rounded-lg border border-border bg-card p-6">
            <div aria-hidden="true" className="mb-6 flex items-center justify-between text-primary">
              <m.icon size={24} />
              <span className="text-sm font-medium tabular-nums text-muted-foreground">0{index + 1}</span>
            </div>
            <h3 className="text-lg font-semibold leading-7">{m.name}</h3>
            <p className="mt-3 mb-6 flex-1 text-sm leading-6 text-muted-foreground">{m.description}</p>
            <Button variant="outline" className="w-full" asChild>
              <Link to={m.to} aria-label={t(`进入${m.name}`, `Open ${m.name}`)}>
                {t("进入板块", "Open module")} <ArrowRight />
              </Link>
            </Button>
          </li>
        ))}
      </ol>
      <p className="mt-6 text-xs leading-5 text-muted-foreground">
        {t(
          "演示工作空间：指标、测试回答与价格为演示数据，未进行真实搜索或市场验证；刷新后恢复默认数据。",
          "Demo workspace: metrics, test answers and prices are demo data, with no live search or market validation; refreshing restores defaults.",
        )}
      </p>
    </>
  );
}
