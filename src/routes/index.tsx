import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BarChart3,
  CircleHelp,
  ClipboardCheck,
  FileText,
  Building2,
  Layers,
  ShoppingBag,
  Scale,
  SearchCheck,
  ShieldAlert,
  Target,
  Users,
  Wallet,
} from "lucide-react";

import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "GEO Buyer Evidence Studio · AI 信息研究与决策平台" },
      {
        name: "description",
        content: "面向企业品牌方、供应商及 B2B 商业主体的 AI 品牌竞争力研究与 GEO 服务决策平台。",
      },
      { property: "og:title", content: "AI Brand Intelligence Studio" },
      { property: "og:description", content: "数据诊断 → 买家调研证据核验 → 服务报价 → 客户方案，四模块闭环。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LandingPage,
});

const PROBLEMS = [
  { icon: CircleHelp, title: "信息不充分", text: "客户在 ChatGPT、Google AI 中的可见度缺少量化数据，售前沟通只能凭印象。" },
  { icon: Users, title: "买家需求缺乏验证", text: "“目标采购人群在用 AI 找供应商”往往只是假设，没有区分直接与间接证据。" },
  { icon: ShieldAlert, title: "销售判断缺少证据", text: "报价和方案与诊断数据脱节，客户难以信任结论，签约决策被拖慢。" },
];

const CAPABILITIES = [
  { icon: BarChart3, to: "/diagnosis", title: "AI 搜索数据诊断", text: "提及、推荐、引用率对比，展示测试问题与原始回答，输出待核验命题。" },
  { icon: SearchCheck, to: "/research", title: "买家证据分级", text: "承接诊断命题，采集并分类证据，标注核验状态，生成核验总结。" },
  { icon: Wallet, to: "/quotation", title: "服务报价测算", text: "服务产品库按结果推荐服务，固定价格规则自动计算报价。" },
  { icon: FileText, to: "/proposal", title: "客户方案生成", text: "十章节执行方案：背景、诊断、目标、策略、计划、预算，可复制与导出。" },
] as const;

const STEPS = [
  { icon: Target, title: "研究目标输入", text: "明确客户行业、目标市场与目标买家" },
  { icon: ClipboardCheck, title: "证据收集", text: "录入监测数据与公开研究来源" },
  { icon: Scale, title: "证据评估", text: "区分直接、间接证据，标出缺口" },
  { icon: FileText, title: "研究结论输出", text: "形成判断、局限与客户方案" },
];

function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link to="/" className="flex items-center gap-2.5 font-semibold">
            <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Layers size={18} />
            </span>
            <span className="hidden sm:inline">GEO Buyer Evidence Studio</span>
            <span className="sm:hidden">GEO BES</span>
          </Link>
          <nav className="flex items-center gap-1 text-sm">
            <a href="#workflow" className="hidden px-3 py-2 text-muted-foreground hover:text-foreground md:inline">工作流程</a>
            <a href="#demo" className="hidden px-3 py-2 text-muted-foreground hover:text-foreground md:inline">Live Demo</a>
            <Button size="sm" asChild>
              <Link to="/dashboard">进入工作台 <ArrowRight /></Link>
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
            <span className="size-1.5 rounded-full bg-primary" /> AI 信息研究与决策平台 · 演示版本
          </span>
          <h1 className="mt-6 text-4xl font-semibold leading-[1.1] tracking-tight md:text-6xl">
            GEO Buyer
            <br />
            <span className="text-primary">Evidence Studio</span>
          </h1>
          <p className="mt-5 max-w-2xl leading-7 text-muted-foreground">
            用 AI 研究信息、核验证据、支持决策。为企业和个人提供两条独立的研究流程。
          </p>
          <div className="mt-10 grid gap-5 md:grid-cols-2 [&>*]:min-w-0">
            <article className="flex flex-col rounded-2xl border border-border bg-card p-7 shadow-xl shadow-primary/5">
              <span className="grid size-11 place-items-center rounded-lg bg-primary text-primary-foreground"><Building2 size={20} /></span>
              <span className="mt-5 text-xs font-semibold tracking-widest text-primary">入口 A · AI BRAND INTELLIGENCE</span>
              <h2 className="mt-2 text-2xl font-semibold">AI 品牌竞争力研究</h2>
              <p className="mt-3 flex-1 text-sm leading-6 text-muted-foreground">面向企业、供应商及 GEO 服务商，提供品牌 AI 可见度诊断、买家需求调研、服务报价及 GEO 优化方案生成。</p>
              <p className="mt-4 text-xs text-muted-foreground">数据诊断 → 买家调研 → 服务报价 → 客户方案</p>
              <Button size="lg" className="mt-6 self-start" asChild>
                <Link to="/dashboard">进入品牌竞争力研究 <ArrowRight /></Link>
              </Button>
            </article>
            <article className="flex flex-col rounded-2xl border border-foreground/15 bg-foreground p-7 text-background">
              <span className="grid size-11 place-items-center rounded-lg bg-background text-foreground"><ShoppingBag size={20} /></span>
              <span className="mt-5 text-xs font-semibold tracking-widest opacity-70">入口 B · AI CONSUMER INTELLIGENCE</span>
              <h2 className="mt-2 text-2xl font-semibold">AI 消费决策研究</h2>
              <p className="mt-3 flex-1 text-sm leading-6 opacity-75">面向个人消费者，提供需求分析、产品研究、品牌口碑分析及智能购买决策建议。</p>
              <p className="mt-4 text-xs opacity-60">需求分析 → 产品研究 → 品牌与口碑 → 购买建议</p>
              <Button size="lg" variant="secondary" className="mt-6 self-start" asChild>
                <Link to="/consumer">进入消费决策研究 <ArrowRight /></Link>
              </Button>
            </article>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 md:py-20">
        <SectionTitle eyebrow="WHY" title="品牌竞争力研究：GEO 售前决策的三个难题" />
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {PROBLEMS.map((p) => (
            <article key={p.title} className="rounded-xl border border-border bg-card p-6">
              <p.icon className="text-primary" size={22} />
              <h3 className="mt-4 font-semibold">{p.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{p.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-border bg-card">
        <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
          <SectionTitle eyebrow="CAPABILITIES" title="品牌竞争力研究 · 核心能力" />
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {CAPABILITIES.map((c) => (
              <Link
                key={c.title}
                to={c.to}
                className="group flex gap-4 rounded-xl border border-border bg-background p-6 transition-colors hover:border-primary"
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
        <SectionTitle eyebrow="WORKFLOW" title="从研究目标到研究结论" />
        <ol className="mt-10 grid gap-4 md:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative rounded-xl border border-border bg-card p-6">
              <span className="text-xs font-semibold text-primary">0{i + 1}</span>
              <s.icon className="mt-3" size={22} />
              <h3 className="mt-3 font-semibold">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{s.text}</p>
              {i < STEPS.length - 1 && (
                <ArrowRight
                  aria-hidden
                  size={18}
                  className="absolute -right-3.5 top-1/2 z-10 hidden -translate-y-1/2 rounded-full border border-border bg-background p-0.5 text-primary md:block"
                />
              )}
            </li>
          ))}
        </ol>
      </section>

      <section id="demo" className="mx-auto max-w-6xl scroll-mt-20 px-5 pb-20">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-primary p-8 text-primary-foreground md:flex-row md:items-center md:p-12">
          <div>
            <span className="text-xs font-semibold tracking-widest opacity-80">LIVE DEMO</span>
            <h2 className="mt-2 text-2xl font-semibold md:text-3xl">打开演示项目，亲手评估一条证据</h2>
            <p className="mt-2 max-w-xl opacity-85">预置美国集装箱篷房演示数据，新增或编辑证据后，客户方案同步更新。</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button size="lg" variant="secondary" asChild>
              <Link to="/research">进入买家调研 <ArrowRight /></Link>
            </Button>
            <Button size="lg" variant="outline" className="border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground" asChild>
              <Link to="/proposal">查看客户方案</Link>
            </Button>
          </div>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-6 text-sm text-muted-foreground sm:flex-row sm:justify-between">
          <span>GEO Buyer Evidence Studio</span>
          <span>演示版本 · 数据为模拟样例</span>
        </div>
      </footer>
    </div>
  );
}

function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div>
      <span className="text-xs font-semibold tracking-widest text-primary">{eyebrow}</span>
      <h2 className="mt-2 text-2xl font-semibold tracking-tight md:text-3xl">{title}</h2>
    </div>
  );
}
