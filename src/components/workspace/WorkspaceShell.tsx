import { Link, useRouterState } from "@tanstack/react-router";
import {
  ArrowUpRight,
  BarChart3,
  Briefcase,
  Gauge,
  ListChecks,
  MessageSquareText,
  PackageSearch,
  ShoppingBag,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  FileText,
  History,
  LayoutDashboard,
  Layers,
  PanelLeft,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useWorkspace } from "@/lib/workspace-store";
import { LanguageSelector } from "./LanguageSelector";
import { displayValue, useLanguage } from "@/lib/i18n";
import { useConsumer } from "@/lib/consumer-store";

const NAV = [
  { path: "/dashboard", label: "项目总览", icon: LayoutDashboard, step: "" },
  { path: "/diagnosis", label: "数据诊断", icon: BarChart3, step: "01" },
  { path: "/research", label: "买家调研", icon: Users, step: "02" },
  { path: "/quotation", label: "服务报价", icon: Wallet, step: "03" },
  { path: "/proposal", label: "客户方案", icon: FileText, step: "04" },
  { path: "/history", label: "历史研究项目", icon: History, step: "" },
];

const CONSUMER_NAV = [
  { path: "/consumer/research", label: "AI 用户搜索与决策研究", icon: ShoppingBag, step: "00" },
  { path: "/consumer", label: "需求分析", icon: ListChecks, step: "01" },
  { path: "/consumer/products", label: "产品研究", icon: PackageSearch, step: "02" },
  { path: "/consumer/reviews", label: "品牌与口碑分析", icon: MessageSquareText, step: "03" },
  { path: "/consumer/decision", label: "购买决策建议", icon: Gauge, step: "04" },
];

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const { locale, t } = useLanguage();
  const translate = (value: string) =>
    locale === "zh"
      ? value
      : ((
          {
            项目总览: "Overview",
            数据诊断: "Data Diagnosis",
            买家调研: "Buyer Research",
            服务报价: "Service Pricing",
            客户方案: "Client Proposal",
            历史研究项目: "Project History",
            需求分析: "Needs Analysis",
            "AI 用户搜索与决策研究": "AI Search & Decision Research",
            产品研究: "Product Research",
            品牌与口碑分析: "Brand & Reviews",
            购买决策建议: "Purchase Decision",
          } as Record<string, string>
        )[value] ?? value);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isConsumer = pathname === "/consumer" || pathname.startsWith("/consumer/");
  const nav = isConsumer ? CONSUMER_NAV : NAV;
  const current = nav.find((n) => n.path === pathname.replace(/\/$/, "")) ?? nav[0];
  const { project, setProject } = useWorkspace();
  const { needs } = useConsumer();
  const [collapsed, setCollapsed] = useState(false);
  const [dialog, setDialog] = useState<null | "project" | "help">(null);
  const [draft, setDraft] = useState(project);

  const openProject = () => {
    setDraft(project);
    setDialog("project");
  };

  return (
    <div className={`workspace ${collapsed ? "is-collapsed" : ""}`}>
      <aside className="workspace-sidebar">
        <Link to="/" className="brand" aria-label={t("返回产品首页", "Back to home")}>
          <span className="brand-mark">
            <Layers size={23} />
          </span>
          <span className="brand-name">
            BrandIQ<span>Studio</span>
          </span>
        </Link>
        <div className="workspace-label">
          <span>
            {isConsumer
              ? t("消费决策研究", "Consumer intelligence")
              : t("品牌竞争力研究", "Brand intelligence")}
          </span>
          <span className="small-tag">DEMO</span>
        </div>
        <nav className="nav-list">
          {nav.map((item) => (
            <Button
              key={item.path}
              variant="ghost"
              asChild
              className={`nav-item h-auto! min-h-10 whitespace-normal! ${current?.path === item.path ? "active" : ""}`}
            >
              <Link to={item.path} activeOptions={{ exact: true }}>
                <item.icon size={19} />
                <span>{translate(item.label)}</span>
                <span className="nav-step">{item.step}</span>
              </Link>
            </Button>
          ))}
        </nav>
        <div className="sidebar-project">
          <div className="eyebrow">
            {isConsumer
              ? t("当前购买需求", "Current purchase")
              : t("当前客户项目", "Current project")}
          </div>
          <span className="project-symbol">
            <Briefcase size={18} />
          </span>
          <strong>{isConsumer ? needs.category : displayValue(project, locale)}</strong>
          <div>
            <span className="status-dot" />{" "}
            {isConsumer
              ? t("演示购买需求", "Demo purchase")
              : t("售前进行中", "Presales in progress")}
          </div>
          {isConsumer ? (
            <Button variant="ghost" className="project-manage" asChild>
              <Link to="/dashboard">
                {t("切换到品牌竞争力研究", "Switch to brand intelligence")}{" "}
                <ArrowUpRight size={14} />
              </Link>
            </Button>
          ) : (
            <Button variant="ghost" className="project-manage" asChild>
              <Link to="/consumer">
                {t("切换到消费决策研究", "Switch to consumer intelligence")}{" "}
                <ShoppingBag size={14} />
              </Link>
            </Button>
          )}
          {!isConsumer && (
            <Button variant="ghost" className="project-manage" onClick={openProject}>
              {t("项目设置", "Project settings")} <ArrowUpRight size={14} />
            </Button>
          )}
        </div>
        <div className="sidebar-bottom">
          <Button variant="ghost" className="help-button" onClick={() => setDialog("help")}>
            <CircleHelp size={18} />
            <span>{t("帮助中心", "Help")}</span>
            <ArrowUpRight size={14} />
          </Button>
          <div className="account">
            <span className="avatar">{t("陈", "C")}</span>
            <div>
              <strong>{t("陈晓", "Chen Xiao")}</strong>
              <span>{t("销售顾问", "Sales consultant")}</span>
            </div>
            <span className="account-status" />
          </div>
        </div>
      </aside>

      <div className="workspace-main">
        <header className="topbar">
          <div className="breadcrumb">
            <Button
              variant="ghost"
              size="icon"
              aria-label={
                collapsed
                  ? t("展开导航", "Expand navigation")
                  : t("收起导航", "Collapse navigation")
              }
              title={
                collapsed
                  ? t("展开导航", "Expand navigation")
                  : t("收起导航", "Collapse navigation")
              }
              onClick={() => setCollapsed(!collapsed)}
            >
              <PanelLeft size={18} />
            </Button>
            <span>{isConsumer ? "AI Consumer Intelligence" : "AI Brand Intelligence"}</span>
            <ChevronRight size={14} />
            <strong>{translate(current?.label ?? "")}</strong>
          </div>
          <div className="topbar-project">
            <span className="status-dot" />
            <span>{isConsumer ? needs.category : displayValue(project, locale)}</span>
            {!isConsumer && (
              <Button
                variant="ghost"
                size="icon"
                aria-label={t("修改客户项目", "Edit project")}
                onClick={openProject}
              >
                <ChevronDown size={15} />
              </Button>
            )}
          </div>
          <LanguageSelector />
          <span className="topbar-avatar avatar">{t("陈", "C")}</span>
        </header>
        <main className="page-content">{children}</main>
        <footer className="workspace-footer">
          <span>GEO Buyer Evidence Studio</span>
          <span>
            <span className="status-dot" /> {t("演示工作空间", "Demo workspace")}{" "}
            <span className="footer-divider">/</span> v0.1
          </span>
        </footer>
      </div>

      {dialog && (
        <div className="modal-backdrop">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="dialog-title"
            className="workspace-modal"
          >
            <div className="section-heading">
              <h2 id="dialog-title">
                {dialog === "project"
                  ? t("客户项目设置", "Project settings")
                  : t("帮助中心", "Help")}
              </h2>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t("关闭", "Close")}
                onClick={() => setDialog(null)}
              >
                <X />
              </Button>
            </div>
            {dialog === "project" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (draft.trim()) {
                    setProject(draft.trim());
                    setDialog(null);
                  }
                }}
              >
                <label className="field-label" htmlFor="project-name">
                  {t("客户项目名称", "Project name")}
                </label>
                <Input
                  id="project-name"
                  value={draft}
                  required
                  onChange={(e) => setDraft(e.target.value)}
                />
                <div className="modal-actions">
                  <Button type="button" variant="outline" onClick={() => setDialog(null)}>
                    {t("取消", "Cancel")}
                  </Button>
                  <Button type="submit">{t("保存项目", "Save project")}</Button>
                </div>
              </form>
            ) : (
              <>
                <p className="text-muted-foreground leading-7">
                  {t(
                    "当前为模拟数据演示版本。四个模块共用同一份数据：诊断生成待核验命题，调研核验证据，报价按固定规则计算，客户方案自动同步。Agent 执行过程均为模拟展示。录入内容仅在本次访问中保留，刷新页面后恢复默认数据。",
                    "This is a demo workspace with shared project data. Diagnosis creates claims, research evaluates evidence, quotation uses fixed pricing rules, and proposals stay synchronized. All agent runs are simulated. Entries last for this visit only; refresh restores demo defaults.",
                  )}
                </p>
                <Button className="mt-5" onClick={() => setDialog(null)}>
                  {t("知道了", "Got it")}
                </Button>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
