import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BarChart3,
  CircleHelp,
  FileText,
  Building2,
  Layers,
  ShoppingBag,
  SearchCheck,
  ShieldAlert,
  Users,
  Wallet,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { LanguageSelector } from "@/components/workspace/LanguageSelector";
import { useLanguage } from "@/lib/i18n";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "GEO 营销服务售前决策支持平台 · GEO Pre-sales Decision Support" },
      {
        name: "description",
        content: "整合品牌数据诊断、买家调研、服务报价与客户方案生成，为企业供应商与采购商提供 GEO 售前决策依据。",
      },
      { property: "og:title", content: "GEO 营销服务售前决策支持平台" },
      { property: "og:description", content: "品牌数据诊断、买家需求证据、服务范围与报价，连贯形成客户商业提案。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LandingPage,
});

function LandingPage() {
  const { t } = useLanguage();
  const PROBLEMS = [
    { icon: CircleHelp, title: t("品牌表现不透明", "Unclear brand performance"), text: t("难以了解品牌在主流 AI 搜索平台中的曝光、提及和竞争表现。", "Limited visibility into brand exposure, mentions and competitive performance across major AI search platforms.") },
    { icon: Users, title: t("买家需求缺乏证据", "Buyer needs lack evidence"), text: t("缺少系统化的买家需求研究，难以判断目标客户真正关注什么。", "Without systematic buyer research, it is difficult to identify what target customers truly care about.") },
    { icon: ShieldAlert, title: t("服务方案缺乏依据", "Proposals lack a research basis"), text: t("诊断结果、客户需求与服务报价相互脱节，难以形成有研究依据的商业提案。", "Disconnected diagnosis results, customer needs and pricing make evidence-based commercial proposals difficult to develop.") },
  ];
  const CAPABILITIES = [
    { icon: BarChart3, to: "/diagnosis", title: t("数据诊断", "Data Diagnosis"), text: t("分析品牌在主流 AI 平台中的表现及竞争情况。", "Analyze brand performance and competition across major AI platforms.") },
    { icon: SearchCheck, to: "/research", title: t("买家调研", "Buyer Research"), text: t("围绕研究问题，人工登记来源、提取、匹配和分析买家需求证据，形成结构化调研结果。", "Record sources manually, extract, match and analyze buyer evidence around research questions to produce structured findings.") },
    { icon: Wallet, to: "/quotation", title: t("服务报价", "Service Pricing"), text: t("根据客户问题与服务范围配置交付内容，按语种、监测模型及执行周期计算报价。", "Configure deliverables around client challenges and service scope, calculating fees by language, monitoring model and execution period.") },
    { icon: FileText, to: "/proposal", title: t("客户方案生成", "Client Proposal"), text: t("整合数据诊断、买家调研与服务报价，形成可复制、可导出的客户提案。", "Combine data diagnosis, buyer research and service pricing into a client proposal ready to copy or export.") },
  ] as const;
  const STEPS = [
    { icon: BarChart3, title: t("品牌数据诊断", "Brand Diagnosis"), text: t("识别品牌现状、AI 搜索表现及竞争问题。", "Identify the brand's current position, AI search performance and competitive challenges.") },
    { icon: SearchCheck, title: t("买家调研", "Buyer Research"), text: t("围绕研究问题开展来源收集、证据提取、分类和分析。", "Collect sources, extract, classify and analyze evidence around research questions.") },
    { icon: Wallet, title: t("服务报价", "Service Pricing"), text: t("确定 GEO 服务范围、交付内容、执行周期和费用。", "Define GEO service scope, deliverables, execution periods and fees.") },
    { icon: FileText, title: t("客户方案生成", "Client Proposal"), text: t("整合前期研究与报价结果，输出客户商业提案草稿。", "Combine research findings and pricing into a draft commercial proposal for the client.") },
  ];
  return (
    <div className="min-h-screen overflow-x-hidden bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link to="/" className="flex items-center gap-2.5 font-semibold">
            <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Layers size={18} />
            </span>
            <span className="hidden sm:inline">{t("GEO 售前决策平台", "GEO Pre-sales Platform")}</span>
            <span className="sm:hidden">GEO</span>
          </Link>
          <nav className="flex items-center gap-1 text-sm">
            <a href="#workflow" className="hidden px-3 py-2 text-muted-foreground hover:text-foreground md:inline">{t("工作流程", "Workflow")}</a>
            <LanguageSelector />
            <Button size="sm" asChild>
              <Link to="/dashboard">{t("进入工作台", "Open workspace")} <ArrowRight /></Link>
            </Button>
          </nav>
        </div>
      </header>

      <section className="relative overflow-hidden border-b border-border">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              "linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
            maskImage: "radial-gradient(ellipse at 50% 0%, black 30%, transparent 75%)",
          }}
        />
        <div className="relative mx-auto max-w-6xl px-5 py-16 md:py-24">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            <span className="size-1.5 rounded-full bg-primary" /> {t("GEO 营销服务 · 演示版本", "GEO Marketing Services · Demo")}
          </span>
          <h1 className="mt-6 max-w-5xl text-3xl font-semibold leading-[1.2] wrap-break-word sm:text-4xl lg:text-5xl">
            {t("GEO 营销服务双端研究与售前决策支持平台", "GEO Buyer Evidence Studio — B2B & Consumer AI Search Intelligence Platform")}
          </h1>
          <p className="mt-5 max-w-3xl leading-7 text-muted-foreground">
            {t("连接企业品牌竞争力与买家 AI 搜索决策，让品牌诊断有数据，让优化判断有证据。一个平台、两个视角、一套关联的决策体系。", "Connecting brand competitiveness with buyer AI search decisions: data behind every diagnosis, evidence behind every optimization. One platform, two perspectives, one linked decision system.")}
          </p>
          <div className="mt-10 grid gap-5 md:grid-cols-2 [&>*]:min-w-0">
            <article className="flex flex-col rounded-lg border border-border bg-card p-7 shadow-xl shadow-primary/5">
              <span className="grid size-11 place-items-center rounded-lg bg-primary text-primary-foreground"><Building2 size={20} /></span>
              <span className="mt-5 text-xs font-semibold tracking-normal text-primary">{t("入口 A · 企业竞争力研究", "ENTRY A · ENTERPRISE INTELLIGENCE")}</span>
              <h2 className="mt-2 text-2xl font-semibold">{t("面向企业供应商与采购商的竞争力研究", "Competitive Intelligence for Enterprise Suppliers and Buyers")}</h2>
              <p className="mt-3 flex-1 text-sm leading-6 text-muted-foreground">{t("围绕企业供应商与采购商的业务需求，开展市场信息分析、竞争力研究和买家需求调研，为企业市场决策及 GEO 营销服务提供研究依据。", "Analyze market information, competitive performance and buyer needs around enterprise suppliers’ and buyers’ business requirements, providing a research basis for market decisions and GEO marketing services.")}</p>
              <p className="mt-4 text-xs text-muted-foreground">{t("数据诊断 → 买家调研 → 服务报价 → 客户方案", "Data Diagnosis → Buyer Research → Service Pricing → Client Proposal")}</p>
              <Button size="lg" className="mt-6 self-start" asChild>
                <Link to="/dashboard">{t("进入竞争力研究", "Open enterprise research")} <ArrowRight /></Link>
              </Button>
            </article>
            <article className="flex flex-col rounded-lg border border-foreground/15 bg-foreground p-7 text-background">
              <span className="grid size-11 place-items-center rounded-lg bg-background text-foreground"><ShoppingBag size={20} /></span>
              <span className="mt-5 text-xs font-semibold tracking-normal opacity-70">{t("入口 B · 消费决策研究", "ENTRY B · CONSUMER INTELLIGENCE")}</span>
              <h2 className="mt-2 text-2xl font-semibold">{t("AI 消费决策研究", "AI Consumer Intelligence")}</h2>
              <p className="mt-3 flex-1 text-sm leading-6 opacity-75">{t("面向个人消费者，提供需求分析、产品研究、品牌口碑分析及购买决策建议。", "For individual consumers: needs analysis, product research, brand and review assessment, and purchase recommendations.")}</p>
              <p className="mt-4 text-xs opacity-60">{t("需求分析 → 产品研究 → 品牌与口碑 → 购买建议", "Needs → Products → Brand & Reviews → Purchase Decision")}</p>
              <Button size="lg" variant="secondary" className="mt-6 self-start" asChild>
                <Link to="/consumer">{t("进入消费决策研究", "Open consumer research")} <ArrowRight /></Link>
              </Button>
            </article>
          </div>
          <p className="mt-5 rounded-lg border border-border bg-card px-5 py-4 text-sm leading-6 text-muted-foreground">
            <strong className="text-foreground">{t("双端联动：", "Linked: ")}</strong>
            {t("B 端发现品牌问题 → 同步至 C 端观察买家 AI 搜索与品牌呈现 → 回传为直接证据、间接证据和证据缺口 → B 端验证问题并生成报价与客户方案。", "Brand side finds issues → consumer side observes buyer AI search and brand presentation → results return as direct, indirect and gap evidence → brand side verifies and builds pricing and proposal.")}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 md:py-20">
        <SectionTitle eyebrow="WHY" title={t("解决的核心问题", "Problems We Solve")} />
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {PROBLEMS.map((p) => (
            <article key={p.title} className="rounded-lg border border-border bg-card p-6">
              <p.icon className="text-primary" size={22} />
              <h3 className="mt-4 font-semibold">{p.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{p.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-border bg-card">
        <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
          <SectionTitle eyebrow="CAPABILITIES" title={t("核心能力", "Core Capabilities")} />
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {CAPABILITIES.map((c) => (
              <Link
                key={c.title}
                to={c.to}
                className="group flex gap-4 rounded-lg border border-border bg-background p-6 transition-colors hover:border-primary"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-accent text-primary">
                  <c.icon size={20} />
                </span>
                <div>
                  <h3 className="flex items-center gap-1.5 font-semibold">
                    {c.title}
                    <ArrowRight size={15} className="opacity-0 transition-opacity group-hover:opacity-100" />
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{c.text}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section id="workflow" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-16 md:py-20">
        <SectionTitle eyebrow="WORKFLOW" title={t("从客户问题识别到客户方案交付", "From Client Challenges to Proposal Delivery")} />
        <ol className="mt-10 grid gap-4 md:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative rounded-lg border border-border bg-card p-6">
              <span className="text-xs font-semibold text-primary">0{i + 1}</span>
              <s.icon className="mt-3" size={22} />
              <h3 className="mt-3 font-semibold">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{s.text}</p>
              {i < STEPS.length - 1 && (
                <ArrowRight
                  aria-hidden
                  size={18}
                  className="absolute -bottom-3.5 left-1/2 z-10 -translate-x-1/2 rotate-90 rounded-full border border-border bg-background p-0.5 text-primary md:top-1/2 md:-right-3.5 md:bottom-auto md:left-auto md:translate-x-0 md:-translate-y-1/2 md:rotate-0"
                />
              )}
            </li>
          ))}
        </ol>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-6 text-sm text-muted-foreground sm:flex-row sm:justify-between">
          <span>{t("GEO 售前决策平台", "GEO Pre-sales Platform")}</span>
          <span>{t("演示版本 · 指标与价格为演示数据，未接入真实搜索", "Demo · Metrics and prices are demo data; no live search integration")}</span>
        </div>
      </footer>
    </div>
  );
}

function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div>
      <span className="text-xs font-semibold tracking-normal text-primary">{eyebrow}</span>
      <h2 className="mt-2 text-2xl font-semibold tracking-normal md:text-3xl">{title}</h2>
    </div>
  );
}
