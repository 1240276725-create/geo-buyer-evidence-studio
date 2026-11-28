/** Product-level catalogue. Every entry is a demo-only detection target. */
export const AI_PLATFORMS = [
  { id: "chatgpt", name: "ChatGPT", provider: "OpenAI", group: "international", mark: "◎" },
  { id: "gemini", name: "Gemini", provider: "Google", group: "international", mark: "✦" },
  {
    id: "google-search",
    name: "Google AI Overviews / AI Mode",
    provider: "Google Search",
    group: "international",
    mark: "G",
  },
  { id: "claude", name: "Claude", provider: "Anthropic", group: "international", mark: "✳" },
  {
    id: "perplexity",
    name: "Perplexity",
    provider: "Perplexity AI",
    group: "international",
    mark: "⌘",
  },
  {
    id: "copilot",
    name: "Microsoft Copilot",
    provider: "Microsoft",
    group: "international",
    mark: "◈",
  },
  { id: "deepseek", name: "DeepSeek", provider: "DeepSeek", group: "domestic", mark: "≈" },
  {
    id: "doubao",
    name: "Doubao",
    zhName: "豆包",
    provider: "ByteDance",
    group: "domestic",
    mark: "●",
  },
  {
    id: "qwen",
    name: "Qwen",
    zhName: "通义千问",
    provider: "Alibaba",
    group: "domestic",
    mark: "◇",
  },
  { id: "kimi", name: "Kimi", provider: "Moonshot AI", group: "domestic", mark: "K" },
  {
    id: "ernie",
    name: "ERNIE Bot",
    zhName: "文心一言",
    provider: "Baidu",
    group: "domestic",
    mark: "✣",
  },
  {
    id: "yuanbao",
    name: "Tencent Yuanbao",
    zhName: "腾讯元宝",
    provider: "Tencent",
    group: "domestic",
    mark: "◉",
  },
  {
    id: "glm",
    name: "GLM",
    zhName: "智谱清言",
    provider: "Zhipu AI",
    group: "domestic",
    mark: "Z",
  },
] as const;
export type PlatformId = (typeof AI_PLATFORMS)[number]["id"];
export type DiagnosisSetup = {
  website: string;
  competitors: Array<{ id: string; name: string; website?: string }>;
  platforms: PlatformId[];
  questions: Array<{ id: string; zh: string; en: string }>;
};
export const DEFAULT_DIAGNOSIS_SETUP: DiagnosisSetup = {
  website: "https://www.allshelterusa.com/",
  competitors: [{ id: "competitor-a", name: "ClearSpan", website: "https://www.clearspan.com/" }],
  platforms: ["chatgpt", "google-search"],
  questions: [
    {
      id: "q1",
      zh: "在美国采购集装箱篷房时，应比较哪些供应商？",
      en: "Which suppliers should a US buyer compare for container shelters?",
    },
    {
      id: "q2",
      zh: "临时仓库篷房应该满足哪些抗风雪与安装要求？",
      en: "What wind, snow and installation requirements should a temporary warehouse shelter meet?",
    },
    {
      id: "q3",
      zh: "设备租赁公司如何选择户外设备存放篷房？",
      en: "How should equipment rental companies choose outdoor storage shelters?",
    },
  ],
};
export function platformId(name: string) {
  if (name === "Google AI") return "google-search";
  return AI_PLATFORMS.find((p) => p.name === name)?.id;
}
