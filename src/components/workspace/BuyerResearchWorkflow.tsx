import { ArrowRight, Download, ExternalLink, Pencil, Play, Plus, Save, Trash2 } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SectionHeading } from "./headings";
import {
  questionSynthesis,
  researchReportText,
  safeSourceUrl,
  type ResearchQuestion,
  type ResearchSource,
} from "@/lib/buyer-research";
import { SOURCE_TYPES, type Evidence } from "@/lib/geo-data";
import { displayValue, useLanguage } from "@/lib/i18n";
import { useWorkspace } from "@/lib/workspace-store";
import { RESEARCH_SOURCE_EN } from "@/lib/research-labels";

const STEPS = [
  ["研究问题识别", "Research Question Identification", 0],
  ["证据搜索与提取", "Evidence Search & Extraction", 1],
  ["证据匹配与分类", "Evidence Matching & Classification", 3],
  ["研究结果总结", "Research Summary", 4],
] as const;
export function BuyerResearchWorkflow({
  stage,
  setStage,
  selected,
  setSelected,
  onExtract,
}: {
  stage: number;
  setStage: (value: number) => void;
  selected: string[];
  setSelected: (value: string[]) => void;
  onExtract: (source: ResearchSource) => void;
}) {
  const { locale, t } = useLanguage();
  const {
    researchQuestions: questions,
    setResearchQuestions,
    evidence,
    setEvidence,
    researchSources: sources,
    setResearchSources,
    researchCompleted,
    setResearchCompleted,
  } = useWorkspace();
  const [editId, setEditId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [objective, setObjective] = useState("");
  const [kind, setKind] = useState<ResearchQuestion["kind"]>("buyer-behavior");
  const emptySource: Omit<ResearchSource, "id"> = {
    questionId: selected[0] ?? questions[0]?.id ?? "",
    title: "",
    source: "",
    url: "",
    date: "",
    sourceType: "行业报告",
    access: "unverified",
  };
  const [source, setSource] = useState(emptySource);
  const [sourceEdit, setSourceEdit] = useState<string | null>(null);
  const [error, setError] = useState("");
  const selectedQuestions = questions.filter((q) => selected.includes(q.id));
  const selectedEvidence = evidence.filter((e) => selected.includes(e.claimId));
  const selectedSources = sources.filter((s) => selected.includes(s.questionId));
  const titleOf = (q: ResearchQuestion) => (locale === "en" ? (q.titleEn ?? q.title) : q.title);
  const objectiveOf = (q: ResearchQuestion) =>
    locale === "en" ? (q.objectiveEn ?? q.objective) : q.objective;
  const origin = (q: ResearchQuestion) =>
    q.origin === "diagnosis"
      ? t("数据诊断同步 · 演示", "Synced diagnosis · demo")
      : q.origin === "manual"
        ? t("手动添加", "Manually added")
        : t("既有研究问题", "Existing research question");
  const assessed = selectedEvidence.filter(
    (e) => e.type === "gap" || (e.matchReason && e.reliability && e.relevance && e.recency),
  );
  const status = (i: number) => {
    if (!selectedQuestions.length) return t("未选择问题", "No questions selected");
    if (i === 0) return t("已选择", "Selected");
    if (i === 1)
      return selectedSources.length || selectedEvidence.some((e) => e.url)
        ? t("已录入来源 · 未自动检索", "Sources recorded · no live retrieval")
        : t("待补充来源", "Sources needed");
    if (i === 2)
      return selectedEvidence.some((e) => e.type !== "gap")
        ? t("已录入摘录", "Excerpts recorded")
        : t("待提取", "Extraction needed");
    if (i === 3)
      return assessed.length === selectedEvidence.length && assessed.length
        ? t("已分类评估", "Classified and assessed")
        : t("待补充评估", "Assessment needed");
    return selectedQuestions.every((q) => researchCompleted.includes(q.id))
      ? t("已汇总 · 含待验证事项", "Synthesized · includes pending items")
      : t("待生成", "Not generated");
  };
  const start = () => {
    if (!selectedQuestions.length) return;
    setStage(1);
    setSource({ ...emptySource, questionId: selectedQuestions[0]?.id ?? "" });
  };
  const generate = () => {
    setResearchCompleted([...new Set([...researchCompleted, ...selected])]);
    setStage(4);
    toast.success(
      t(
        "已按现有证据生成总结；证据不足的部分保留待验证。",
        "Summary generated from existing evidence; unsupported parts remain pending.",
      ),
    );
  };
  const exportReport = () => {
    const text = researchReportText(
      questions.filter((q) => researchCompleted.includes(q.id)),
      evidence,
      locale,
    );
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "buyer-research-report.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const saveQuestion = (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !objective.trim())
      return setError(t("请填写研究问题和研究目标。", "Enter a research question and objective."));
    const previous = questions.find((q) => q.id === editId);
    const q: ResearchQuestion = {
      ...(previous ?? {
        id: `manual-${crypto.randomUUID()}`,
        origin: "manual",
        detail: "",
        evidenceRequirement: "",
      }),
      title: title.trim(),
      objective: objective.trim(),
      kind,
    };
    // Edited content belongs to the user, not the old default translation.
    delete q.titleEn;
    delete q.objectiveEn;
    setResearchQuestions(
      previous ? questions.map((item) => (item.id === editId ? q : item)) : [...questions, q],
    );
    if (!previous) setSelected([...selected, q.id]);
    setResearchCompleted(researchCompleted.filter((id) => id !== q.id));
    setTitle("");
    setObjective("");
    setEditId(null);
    setError("");
  };
  const deleteQuestion = (q: ResearchQuestion) => {
    const linked = evidence.filter((e) => e.claimId === q.id).length;
    if (
      !window.confirm(
        t(
          `删除此问题及关联的 ${linked} 条证据？`,
          `Delete this question and its ${linked} linked evidence records?`,
        ),
      )
    )
      return;
    setResearchQuestions(questions.filter((item) => item.id !== q.id));
    setEvidence(evidence.filter((e) => e.claimId !== q.id));
    setResearchSources(sources.filter((s) => s.questionId !== q.id));
    setResearchCompleted(researchCompleted.filter((id) => id !== q.id));
    setSelected(selected.filter((id) => id !== q.id));
    if (editId === q.id) {
      setEditId(null);
      setTitle("");
      setObjective("");
    }
  };
  const saveSource = (event: React.FormEvent) => {
    event.preventDefault();
    if (
      !source.title.trim() ||
      !safeSourceUrl(source.url) ||
      !questions.some((q) => q.id === source.questionId)
    )
      return setError(
        t(
          "请填写来源名称、有效的 HTTP/HTTPS 链接并关联研究问题。",
          "Enter a source title, valid HTTP/HTTPS URL and linked question.",
        ),
      );
    const value: ResearchSource = { ...source, id: sourceEdit ?? crypto.randomUUID() };
    setResearchSources(
      sourceEdit ? sources.map((s) => (s.id === sourceEdit ? value : s)) : [...sources, value],
    );
    setResearchCompleted(researchCompleted.filter((id) => id !== source.questionId));
    setSource(emptySource);
    setSourceEdit(null);
    setError("");
  };
  return (
    <>
      <div className="demo-disclaimer">
        {t(
          "未接入真实搜索或 AI 模型：来源由用户录入，提取与匹配基于已录入证据；演示诊断回答不代表真实采购行为。刷新恢复默认数据。",
          "No live search or AI model is connected. Sources are entered manually; extraction and matching use recorded evidence. Demo diagnosis answers do not prove real buyer behavior. Refresh restores defaults.",
        )}
      </div>
      <nav className="research-stage-nav grid-cols-4! max-[700px]:grid-cols-2! [&>button:last-child]:col-auto!" aria-label={t("调研阶段", "Research stages")}>
        {STEPS.map(([zh, en, target], i) => (
          <Button
            key={en}
            variant={stage === target || (target === 1 && stage === 2) ? "secondary" : "ghost"}
            aria-current={stage === target || (target === 1 && stage === 2) ? "step" : undefined}
            onClick={() => {
              setStage(target);
              setError("");
            }}
          >
            <span className="text-xs text-muted-foreground">0{i + 1}</span>
            <strong>{t(zh, en)}</strong>
            <small>{status(target)}</small>
          </Button>
        ))}
      </nav>
      {(stage === 1 || stage === 2) && <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label={t("证据搜索与提取", "Evidence Search & Extraction")}>
        <Button variant={stage === 1 ? "secondary" : "outline"} onClick={() => setStage(1)}>{t("搜索与登记来源", "Search and record sources")}</Button>
        <Button variant={stage === 2 ? "secondary" : "outline"} onClick={() => setStage(2)}>{t("提取与录入证据", "Extract and record evidence")}</Button>
      </div>}
      <div className="research-toolbar">
        <label>
          {t("当前研究问题", "Current question scope")}
          <select
            className="native-select"
            value={selected.length === 1 ? selected[0] : "all"}
            onChange={(event) =>
              setSelected(
                event.target.value === "all" ? questions.map((q) => q.id) : [event.target.value],
              )
            }
          >
            <option value="all">{t("全部问题", "All questions")}</option>
            {questions.map((q) => (
              <option key={q.id} value={q.id}>
                {titleOf(q)}
              </option>
            ))}
          </select>
        </label>
        <Button disabled={!selectedQuestions.length} onClick={generate}>
          <Play />
          {t("生成研究总结", "Generate synthesis")}
        </Button>
        <Button variant="outline" disabled={!researchCompleted.length} onClick={exportReport}>
          <Download />
          {t("导出完整报告", "Export full report")}
        </Button>
      </div>
      {stage === 0 && (
        <>
          <SectionHeading
            title={t("01 研究问题", "01 Research Questions")}
            extra={
              <Button disabled={!selectedQuestions.length} onClick={start}>
                <Play />
                {t("启动调研", "Start research")}
              </Button>
            }
          />
          <div className="claim-grid">
            {questions.map((q) => {
              const s = questionSynthesis(q, evidence);
              return (
                <article className="claim-card" key={q.id} data-testid={`claim-${q.id}`}>
                  <div className="claim-head">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selected.includes(q.id)}
                        onChange={(event) =>
                          setSelected(
                            event.target.checked
                              ? [...selected, q.id]
                              : selected.filter((id) => id !== q.id),
                          )
                        }
                        aria-label={`${t("选择问题", "Select question")}: ${titleOf(q)}`}
                      />
                      <span className="claim-meta">{origin(q)}</span>
                    </label>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`${t("编辑问题", "Edit question")}: ${titleOf(q)}`}
                        onClick={() => {
                          setEditId(q.id);
                          setTitle(titleOf(q));
                          setObjective(objectiveOf(q));
                          setKind(q.kind);
                        }}
                      >
                        <Pencil size={14} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`${t("删除问题", "Delete question")}: ${titleOf(q)}`}
                        onClick={() => deleteQuestion(q)}
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </div>
                  <h3>{titleOf(q)}</h3>
                  <p>{objectiveOf(q)}</p>
                  <span className={`status-badge ${s.status}`}>
                    {t("关联证据", "Linked evidence")}:{" "}
                    {evidence.filter((e) => e.claimId === q.id).length}
                  </span>
                  {q.syncedAt && (
                    <p className="claim-meta">
                      {t("同步时间", "Synced at")}: {q.syncedAt}
                    </p>
                  )}
                  {q.diagnosis && (
                    <details className="research-details">
                      <summary>
                        {t("关联 AI 检测结果（演示）", "Linked AI diagnosis (demo)")}
                      </summary>
                      <p>{q.detail}</p>
                      <div className="table-scroll">
                        <table className="data-table">
                          <thead>
                            <tr>
                              <th>{t("平台", "Platform")}</th>
                              <th>{t("有效回答", "Valid answers")}</th>
                              <th>
                                {t(
                                  "品牌提及 / 推荐 / 引用",
                                  "Brand mentions / recommendations / citations",
                                )}
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {q.diagnosis.metrics.map((m) => (
                              <tr key={m.platform}>
                                <td>
                                  {m.platform === "Google AI"
                                    ? "Google AI Overviews / AI Mode"
                                    : m.platform}
                                </td>
                                <td>{m.answers}</td>
                                <td>
                                  {m.brand} / {m.brandRecommended} / {m.brandCited}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      {q.diagnosis.samples.map((a) => (
                        <details key={a.id} className="research-details">
                          <summary>
                            {a.platform === "Google AI"
                              ? "Google AI Overviews / AI Mode"
                              : a.platform}{" "}
                            · {locale === "en" ? (a.questionEn ?? a.question) : a.question}
                          </summary>
                          <p>{locale === "en" ? (a.answerEn ?? a.answer) : a.answer}</p>
                          <p>{a.sampledAt}</p>
                          <p>
                            {t(
                              "品牌提及 / 推荐 / 引用",
                              "Brand mention / recommendation / citation",
                            )}
                            :{" "}
                            {[a.brandMentioned, a.brandRecommended, a.brandCited]
                              .map((v) => (v ? t("是", "Yes") : t("否", "No")))
                              .join(" / ")}
                          </p>
                        </details>
                      ))}
                    </details>
                  )}
                </article>
              );
            })}
          </div>
          {!questions.length && (
            <p className="pending-evidence">
              {t(
                "暂无研究问题，可手动添加或从数据诊断同步。",
                "No questions. Add one manually or sync from diagnosis.",
              )}
            </p>
          )}
          <form className="form-section" onSubmit={saveQuestion}>
            <SectionHeading
              title={
                editId
                  ? t("编辑研究问题", "Edit research question")
                  : t("手动添加研究问题", "Add research question manually")
              }
            />
            <div className="form-grid">
              <div className="field-wide">
                <label className="field-label" htmlFor="rq-title">
                  {t("研究问题", "Research question")}
                </label>
                <Input id="rq-title" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="field-wide">
                <label className="field-label" htmlFor="rq-objective">
                  {t("研究目标", "Research objective")}
                </label>
                <Textarea
                  id="rq-objective"
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                />
              </div>
              <label className="field-label">
                {t("问题类型", "Question type")}
                <select
                  className="native-select"
                  value={kind}
                  onChange={(e) => setKind(e.target.value as ResearchQuestion["kind"])}
                >
                  <option value="buyer-behavior">
                    {t("买家需求、行为与决策", "Buyer needs, behavior and decisions")}
                  </option>
                  <option value="ai-metric">
                    {t("AI 检测指标核验", "AI metric verification")}
                  </option>
                </select>
              </label>
            </div>
            {error && (
              <p role="alert" className="form-error">
                {error}
              </p>
            )}
            <div className="form-actions">
              {editId && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEditId(null);
                    setTitle("");
                    setObjective("");
                  }}
                >
                  {t("取消", "Cancel")}
                </Button>
              )}
              <Button type="submit">
                {editId ? <Save /> : <Plus />}
                {editId
                  ? t("保存问题", "Save question")
                  : t("添加研究问题", "Add research question")}
              </Button>
            </div>
          </form>
        </>
      )}
      {stage === 1 && (
        <>
          <SectionHeading
            title={t("02 证据搜索", "02 Evidence Retrieval")}
            subtitle={t(
              "人工检索 · 来源访问状态由用户确认，系统不会自动验证链接内容",
              "Manual retrieval · access status is user-confirmed; source content is not automatically verified",
            )}
          />
          <p className="text-sm text-muted-foreground mb-4">
            {t(
              "行业报告、买家评价、采购论坛、企业案例、行业媒体、技术文档；未找到的资料保留证据缺口。",
              "Industry reports, buyer reviews, procurement forums, business cases, trade media and technical documents; missing material remains an evidence gap.",
            )}
          </p>
          {selectedQuestions.map((q) => (
            <a
              key={q.id}
              className="source-link mr-4"
              target="_blank"
              rel="noopener noreferrer"
              href={`https://www.google.com/search?q=${encodeURIComponent(titleOf(q))}`}
            >
              {t("打开外部搜索", "Open external search")}: {titleOf(q)} <ExternalLink size={12} />
            </a>
          ))}
          <form className="form-section mt-5" onSubmit={saveSource}>
            <div className="form-grid">
              <label className="field-label field-wide">
                {t("关联研究问题", "Linked research question")}
                <select
                  className="native-select"
                  value={source.questionId}
                  onChange={(e) => setSource({ ...source, questionId: e.target.value })}
                >
                  <option value="">{t("选择问题", "Select a question")}</option>
                  {questions.map((q) => (
                    <option key={q.id} value={q.id}>
                      {titleOf(q)}
                    </option>
                  ))}
                </select>
              </label>
              {(
                [
                  ["title", "资料名称", "Source title"],
                  ["source", "来源名称", "Publisher"],
                  ["url", "来源链接", "Source URL"],
                  ["date", "发布时间（未知可留空）", "Publication date (blank if unknown)"],
                ] as const
              ).map(([key, zh, en]) => (
                <label key={key} className="field-label">
                  {t(zh, en)}
                  <Input
                    value={source[key]}
                    onChange={(e) => setSource({ ...source, [key]: e.target.value })}
                  />
                </label>
              ))}
              <label className="field-label">
                {t("来源类型", "Source type")}
                <select
                  className="native-select"
                  value={source.sourceType}
                  onChange={(e) => setSource({ ...source, sourceType: e.target.value })}
                >
                  {SOURCE_TYPES.map((v) => (
                    <option key={v} value={v}>
                      {locale === "en" ? (RESEARCH_SOURCE_EN[v] ?? v) : v}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-label">
                {t("访问核验", "Access verification")}
                <select
                  className="native-select"
                  value={source.access}
                  onChange={(e) =>
                    setSource({ ...source, access: e.target.value as ResearchSource["access"] })
                  }
                >
                  <option value="unverified">{t("未核验", "Unverified")}</option>
                  <option value="verified">{t("用户已核验", "Verified by user")}</option>
                  <option value="unavailable">{t("无法访问", "Unavailable")}</option>
                </select>
              </label>
            </div>
            {error && (
              <p role="alert" className="form-error">
                {error}
              </p>
            )}
            <div className="form-actions">
              {sourceEdit && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSourceEdit(null);
                    setSource(emptySource);
                  }}
                >
                  {t("取消", "Cancel")}
                </Button>
              )}
              <Button type="submit">
                <Save />
                {sourceEdit ? t("保存来源", "Save source") : t("录入来源", "Record source")}
              </Button>
            </div>
          </form>
          <div className="evidence-list">
            {selectedSources.map((s) => (
              <article key={s.id} className="evidence-card indirect">
                <div className="evidence-card-head">
                  <h3>{s.title}</h3>
                  <div className="evidence-actions">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`${t("编辑来源", "Edit source")}: ${s.title}`}
                      onClick={() => {
                        const { id, ...rest } = s;
                        setSourceEdit(id);
                        setSource(rest);
                      }}
                    >
                      <Pencil size={14} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`${t("删除来源", "Delete source")}: ${s.title}`}
                      onClick={() => {
                        if (evidence.some((e) => e.retrievalSourceId === s.id)) {
                          toast.error(
                            t(
                              "此来源已有证据摘录，请先删除关联证据。",
                              "This source has extracted evidence. Delete its evidence first.",
                            ),
                          );
                          return;
                        }
                        setResearchSources(sources.filter((item) => item.id !== s.id));
                      }}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>
                <p>{(() => { const q = questions.find((q) => q.id === s.questionId); return q ? titleOf(q) : t("待核实", "Unverified"); })()}</p>
                <p className="claim-meta">
                  {locale === "en" ? RESEARCH_SOURCE_EN[s.sourceType] ?? s.sourceType : s.sourceType} · {displayValue(s.date, locale) || t("发布时间未知", "Publication date unknown")} ·{" "}
                  {s.access === "verified"
                    ? t("用户已核验", "Verified by user")
                    : s.access === "unavailable"
                      ? t("无法访问", "Unavailable")
                      : t("未核验", "Unverified")}
                </p>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="source-link">
                  {t("查看原始来源", "View original source")} <ExternalLink size={12} />
                </a>
                <Button
                  className="ml-3"
                  variant="outline"
                  disabled={s.access !== "verified"}
                  onClick={() => onExtract(s)}
                >
                  {t("提取此来源证据", "Extract evidence from source")}
                </Button>
              </article>
            ))}
          </div>
          {!selectedSources.length && (
            <p className="pending-evidence">
              {t(
                "尚未录入检索来源；现有证据的来源链接保留在证据匹配中。",
                "No retrieval sources recorded; existing evidence links remain in Evidence Matching.",
              )}
            </p>
          )}
        </>
      )}
      {stage === 4 && (
        <>
          <SectionHeading title={t("04 研究结果总结", "04 Research Summary")} extra={
            <Button asChild disabled={!researchCompleted.length} variant="outline">
              <Link to="/proposal" onClick={(event) => { if (!researchCompleted.length) { event.preventDefault(); return; } toast.success(t("调研结果已同步至客户方案", "Research results are available in the client proposal")); }}>
                {t("同步至客户方案", "Sync to client proposal")} <ArrowRight />
              </Link>
            </Button>
          } />
          {selectedQuestions.map((q) =>
            researchCompleted.includes(q.id) ? (
              <ResearchSynthesis key={q.id} question={q} evidence={evidence} />
            ) : (
              <div className="py-4 border-b border-border" key={q.id}>
                <h3>{titleOf(q)}</h3>
                <p className="pending-evidence">
                  {t(
                    "尚未生成总结，请选择问题并生成。",
                    "No summary yet. Select questions and generate synthesis.",
                  )}
                </p>
              </div>
            ),
          )}
        </>
      )}
    </>
  );
}

function ResearchSynthesis({
  question: q,
  evidence,
}: {
  question: ResearchQuestion;
  evidence: Evidence[];
}) {
  const { t, locale } = useLanguage();
  const s = questionSynthesis(q, evidence);
  const groups: Array<[string, Evidence[]]> = [
    [t("核心发现（仅限证据范围）", "Core findings (evidence-scoped)"), s.findings],
    [t("直接证据", "Direct evidence"), s.direct],
    [t("间接证据", "Indirect evidence"), s.indirect],
    [t("证据缺口", "Evidence gaps"), s.gaps],
    [t("存在矛盾", "Conflicting evidence"), s.conflicts],
  ];
  return (
    <section className="research-synthesis" data-testid={`synthesis-${q.id}`}>
      <h3>{locale === "en" ? (q.titleEn ?? q.title) : q.title}</h3>
      <p>{locale === "en" ? (q.objectiveEn ?? q.objective) : q.objective}</p>
      {groups.map(([label, rows]) => (
        <details key={label} className="research-details" open={rows.length > 0}>
          <summary>
            {label} · {rows.length}
          </summary>
          {!rows.length ? (
            <p className="pending-evidence">
              {t("尚无充分证据支持", "Insufficient supporting evidence")}
            </p>
          ) : (
            rows.map((e) => (
              <div key={e.id} className="py-3 border-b border-border">
                <span className={`evidence-type ${e.type}`}>
                  {e.type === "direct"
                    ? t("直接证据", "Direct evidence")
                    : e.type === "indirect"
                      ? t("间接证据", "Indirect evidence")
                      : t("证据缺口", "Evidence gap")}
                </span>
                <strong className="block">
                  [{e.id}] {displayValue(e.title, locale)}
                </strong>
                <blockquote>{displayValue(e.excerpt || e.conclusion, locale)}</blockquote>
                <p>
                  {t("匹配理由", "Match rationale")}: {displayValue(e.matchReason, locale) || t("待补充", "Pending")}
                </p>
                <p>
                  {t("局限", "Limitation")}: {displayValue(e.limitation, locale) || t("待评估", "Not assessed")}
                </p>
                {safeSourceUrl(e.url) && (
                  <a href={e.url} className="source-link" target="_blank" rel="noopener noreferrer">
                    {e.source || displayValue(e.title, locale)} · {displayValue(e.date, locale) || t("日期未知", "Date unknown")}{" "}
                    <ExternalLink size={12} />
                  </a>
                )}
              </div>
            ))
          )}
        </details>
      ))}
      <h4>{t("研究结论", "Research conclusion")}</h4>
      <p>
        {s.status === "supported"
          ? t(
              "仅在上述引用证据覆盖范围内得到支持；不代表已证实完整采购行为或因果关系。",
              "Supported only within the cited evidence scope; this does not establish full purchasing behavior or causality.",
            )
          : s.status === "contradicted"
            ? t(
                "存在矛盾，研究结论仍待验证。",
                "Conflicting evidence; the conclusion remains pending.",
              )
            : t(
                "尚无充分证据支持；间接资料仅提供辅助判断，不能证明目标买家的真实行为。",
                "Insufficient supporting evidence; indirect material only informs auxiliary judgments, not actual target buyer behavior.",
              )}
      </p>
      <h4>{t("待验证事项", "Pending verification")}</h4>
      <ul>
        {s.pending.length ? (
          [...new Set(s.pending)].map((v) => <li key={v}>{displayValue(v, locale)}</li>)
        ) : (
          <li>
            {t(
              "通过买家访谈、客户反馈或其他资料核验目标人群、实际行为及证据覆盖范围。",
              "Validate audience, actual behavior and evidence coverage through buyer interviews, customer feedback or other sources.",
            )}
          </li>
        )}
      </ul>
    </section>
  );
}
