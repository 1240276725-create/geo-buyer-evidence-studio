import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import {
  DEFAULT_ANSWER_SAMPLES,
  DEFAULT_EVIDENCE,
  DEFAULT_MONITORING,
  DEFAULT_PROFILE,
  DEFAULT_QUOTE,
  type AiAnswerSample,
  type CompanyProfile,
  type Evidence,
  type HistorySnapshot,
  type PlatformRow,
  type QuoteConfig,
} from "./geo-data";

import { DEFAULT_DIAGNOSIS_SETUP, type DiagnosisSetup } from "./diagnosis-platforms";
import {
  defaultResearchQuestions,
  diagnosisSignature,
  syncResearchQuestions,
  type ResearchQuestion,
  type ResearchSource,
} from "./buyer-research";

export function cloneDefaultMonitoring() {
  return DEFAULT_MONITORING.map((row) => ({ ...row }));
}
export function cloneDefaultAnswers() {
  return DEFAULT_ANSWER_SAMPLES.map((sample) => ({ ...sample }));
}
export function cloneDefaultEvidence() {
  return DEFAULT_EVIDENCE.map((item) => ({ ...item }));
}
export function cloneDefaultProfile() {
  return { ...DEFAULT_PROFILE };
}
export function cloneDefaultQuote(): QuoteConfig {
  return {
    ...DEFAULT_QUOTE,
    languages: [...DEFAULT_QUOTE.languages],
    monitoringPlatforms: [...(DEFAULT_QUOTE.monitoringPlatforms ?? [])],
    selectedServices: [...DEFAULT_QUOTE.selectedServices],
    serviceQuantities: { ...DEFAULT_QUOTE.serviceQuantities },
  };
}

function cloneSnapshot(snapshot: HistorySnapshot): HistorySnapshot {
  return {
    ...snapshot,
    ...(snapshot.proposalNotes ? { proposalNotes: structuredClone(snapshot.proposalNotes) } : {}),
    ...(snapshot.researchQuestions
      ? { researchQuestions: structuredClone(snapshot.researchQuestions) }
      : {}),
    ...(snapshot.researchSources
      ? { researchSources: structuredClone(snapshot.researchSources) }
      : {}),
    ...(snapshot.researchCompleted ? { researchCompleted: [...snapshot.researchCompleted] } : {}),
    ...(snapshot.diagnosisSetup
      ? { diagnosisSetup: structuredClone(snapshot.diagnosisSetup) }
      : {}),
    ...(snapshot.reportCompetitors
      ? { reportCompetitors: structuredClone(snapshot.reportCompetitors) }
      : {}),
    profile: { ...snapshot.profile },
    monitoring: snapshot.monitoring.map((row) => ({ ...row })),
    answerSamples: snapshot.answerSamples.map((sample) => ({ ...sample })),
    evidence: snapshot.evidence.map((item) => ({ ...item })),
    config: {
      ...snapshot.config,
      languages: [...snapshot.config.languages],
      ...(snapshot.config.monitoringPlatforms ? { monitoringPlatforms: [...snapshot.config.monitoringPlatforms] } : {}),
      selectedServices: [...snapshot.config.selectedServices],
      serviceQuantities: { ...snapshot.config.serviceQuantities },
    },
  };
}

function demoArchive(): HistorySnapshot {
  return {
    diagnosisSetup: structuredClone(DEFAULT_DIAGNOSIS_SETUP),
    reportCompetitors: structuredClone(DEFAULT_DIAGNOSIS_SETUP.competitors),
    id: "demo-archive",
    name: "工业仓储品牌 · 美国市场",
    savedAt: "2026-11-26 16:20 · 演示归档",
    project: "工业仓储品牌 · 美国市场",
    profile: { ...DEFAULT_PROFILE, company: "工业仓储品牌（演示归档）" },
    monitoring: cloneDefaultMonitoring(),
    answerSamples: cloneDefaultAnswers(),
    evidence: cloneDefaultEvidence(),
    config: cloneDefaultQuote(),
  };
}

type Workspace = {
  proposalNotes: Partial<Record<"zh" | "en", Record<string, string>>>;
  setProposalNotes: (value: Partial<Record<"zh" | "en", Record<string, string>>>) => void;
  researchQuestions: ResearchQuestion[];
  setResearchQuestions: (value: ResearchQuestion[]) => void;
  researchSources: ResearchSource[];
  setResearchSources: (value: ResearchSource[]) => void;
  researchCompleted: string[];
  setResearchCompleted: (value: string[]) => void;
  researchSyncSignature: string;
  syncDiagnosisToResearch: () => void;
  diagnosisSetup: DiagnosisSetup;
  setDiagnosisSetup: (value: DiagnosisSetup) => void;
  reportCompetitors: DiagnosisSetup["competitors"];
  setReportCompetitors: (value: DiagnosisSetup["competitors"]) => void;
  project: string;
  setProject: (value: string) => void;
  profile: CompanyProfile;
  setProfile: (value: CompanyProfile) => void;
  monitoring: PlatformRow[];
  setMonitoring: (value: PlatformRow[]) => void;
  answerSamples: AiAnswerSample[];
  setAnswerSamples: (value: AiAnswerSample[]) => void;
  evidence: Evidence[];
  setEvidence: (value: Evidence[]) => void;
  config: QuoteConfig;
  setConfig: (value: QuoteConfig) => void;
  history: HistorySnapshot[];
  saveSnapshot: () => void;
  loadSnapshot: (id: string) => void;
  deleteSnapshot: (id: string) => void;
};

const WorkspaceContext = createContext<Workspace | null>(null);

/** One in-memory source for every module; refresh restores the labelled demo defaults. */
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [proposalNotes, setProposalNotes] = useState<Partial<Record<"zh" | "en", Record<string, string>>>>({});
  const [researchQuestions, setResearchQuestions] = useState<ResearchQuestion[]>(() =>
    defaultResearchQuestions(DEFAULT_MONITORING),
  );
  const [researchSources, setResearchSources] = useState<ResearchSource[]>([]);
  const [researchCompleted, setResearchCompleted] = useState<string[]>([]);
  const [researchSyncSignature, setResearchSyncSignature] = useState("");
  const [diagnosisSetup, setDiagnosisSetup] = useState<DiagnosisSetup>(() =>
    structuredClone(DEFAULT_DIAGNOSIS_SETUP),
  );
  const [reportCompetitors, setReportCompetitors] = useState<DiagnosisSetup["competitors"]>(() =>
    structuredClone(DEFAULT_DIAGNOSIS_SETUP.competitors),
  );
  const [project, setProject] = useState("集装箱篷房 · 美国市场");
  const [profile, setProfile] = useState<CompanyProfile>(cloneDefaultProfile);
  const [monitoring, setMonitoring] = useState<PlatformRow[]>(cloneDefaultMonitoring);
  const [answerSamples, setAnswerSamples] = useState<AiAnswerSample[]>(cloneDefaultAnswers);
  const [evidence, setEvidence] = useState<Evidence[]>(cloneDefaultEvidence);
  const [config, setConfig] = useState<QuoteConfig>(cloneDefaultQuote);
  const [history, setHistory] = useState<HistorySnapshot[]>(() => [demoArchive()]);

  const syncDiagnosisToResearch = () => {
    const signature = diagnosisSignature(monitoring, answerSamples);
    if (signature === researchSyncSignature) return;
    setResearchQuestions((current) =>
      syncResearchQuestions(current, monitoring, answerSamples, new Date().toISOString()),
    );
    setResearchSyncSignature(signature);
    setResearchCompleted([]);
  };

  const saveSnapshot = () => {
    const snapshot: HistorySnapshot = {
      proposalNotes: structuredClone(proposalNotes),
      researchQuestions: structuredClone(researchQuestions),
      researchSources: structuredClone(researchSources),
      researchCompleted: [...researchCompleted],
      researchSyncSignature,
      diagnosisSetup: structuredClone(diagnosisSetup),
      reportCompetitors: structuredClone(reportCompetitors),
      id: crypto.randomUUID(),
      name: project,
      savedAt: new Date().toLocaleString("zh-CN", { hour12: false }),
      project,
      profile: { ...profile },
      monitoring: monitoring.map((row) => ({ ...row })),
      answerSamples: answerSamples.map((sample) => ({ ...sample })),
      evidence: evidence.map((item) => ({ ...item })),
      config: {
        ...config,
        languages: [...config.languages],
        ...(config.monitoringPlatforms ? { monitoringPlatforms: [...config.monitoringPlatforms] } : {}),
        selectedServices: [...config.selectedServices],
        serviceQuantities: { ...config.serviceQuantities },
      },
    };
    setHistory((current) => [snapshot, ...current]);
  };

  const loadSnapshot = (id: string) => {
    const found = history.find((item) => item.id === id);
    if (!found) return;
    const snapshot = cloneSnapshot(found);
    setProject(snapshot.project);
    setProposalNotes(snapshot.proposalNotes ?? {});
    setProfile(snapshot.profile);
    setMonitoring(snapshot.monitoring);
    setAnswerSamples(snapshot.answerSamples);
    setReportCompetitors(
      snapshot.reportCompetitors ?? [{ id: "competitor-a", name: snapshot.profile.competitorName }],
    );
    setDiagnosisSetup(
      snapshot.diagnosisSetup ?? {
        ...structuredClone(DEFAULT_DIAGNOSIS_SETUP),
        competitors: [{ id: "competitor-a", name: snapshot.profile.competitorName }],
      },
    );
    setEvidence(snapshot.evidence);
    setResearchQuestions(
      snapshot.researchQuestions ?? defaultResearchQuestions(snapshot.monitoring),
    );
    setResearchSources(snapshot.researchSources ?? []);
    setResearchCompleted(snapshot.researchCompleted ?? []);
    setResearchSyncSignature(snapshot.researchSyncSignature ?? "");
    setConfig(snapshot.config);
  };

  const deleteSnapshot = (id: string) =>
    setHistory((current) => current.filter((item) => item.id !== id));

  const value = useMemo(
    () => ({
      proposalNotes,
      setProposalNotes,
      researchQuestions,
      setResearchQuestions,
      researchSources,
      setResearchSources,
      researchCompleted,
      setResearchCompleted,
      researchSyncSignature,
      syncDiagnosisToResearch,
      diagnosisSetup,
      setDiagnosisSetup,
      reportCompetitors,
      setReportCompetitors,
      project,
      setProject,
      profile,
      setProfile,
      monitoring,
      setMonitoring,
      answerSamples,
      setAnswerSamples,
      evidence,
      setEvidence,
      config,
      setConfig,
      history,
      saveSnapshot,
      loadSnapshot,
      deleteSnapshot,
    }),
    [
      proposalNotes,
      researchQuestions,
      researchSources,
      researchCompleted,
      researchSyncSignature,
      diagnosisSetup,
      reportCompetitors,
      project,
      profile,
      monitoring,
      answerSamples,
      evidence,
      config,
      history,
    ],
  );
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error("Workspace provider missing");
  return context;
}
