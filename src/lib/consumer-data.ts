/** AI Consumer Intelligence demo data. Every product, spec and review here is fictional demo content. */
export type ConsumerNeeds = {
  category: string;
  scenario: string;
  budget: number;
  mustHave: string[];
  priority: "价格" | "性能" | "口碑";
};

export type ConsumerProduct = {
  id: string;
  name: string;
  brand: string;
  price: number | null; // null = 待补充
  performance: number | null; // 0-100 demo score, null = 待补充
  features: string[];
  /** Linked (B-synced) candidates record each requirement explicitly; a missing key means 待补充. */
  featureStatus?: Record<string, "yes" | "no">;
  role?: "brand" | "competitor";
  pros: string;
  cons: string;
};

export type ReviewSummary = {
  productId: string;
  brandBackground: string;
  rating: number | null; // 0-5 demo rating, null = 待补充
  positive: string;
  issues: string;
  focus?: string;
  controversy?: string;
  risk: "低" | "中" | "高";
};

export const CONSUMER_FEATURES = ["主动降噪", "续航 30 小时以上", "多设备连接", "通话降噪", "佩戴舒适"];

export const DEFAULT_NEEDS: ConsumerNeeds = {
  category: "通勤降噪耳机",
  scenario: "每天地铁通勤约 1.5 小时，偶尔在办公室开视频会议",
  budget: 1500,
  mustHave: ["主动降噪", "通话降噪"],
  priority: "性能",
};

export const DEFAULT_PRODUCTS: ConsumerProduct[] = [
  { id: "p1", name: "演示产品 A · 旗舰降噪款", brand: "演示品牌甲", price: 1899, performance: 92, features: ["主动降噪", "续航 30 小时以上", "多设备连接", "通话降噪", "佩戴舒适"], pros: "降噪与音质表现最强", cons: "价格超出预算" },
  { id: "p2", name: "演示产品 B · 均衡款", brand: "演示品牌乙", price: 1299, performance: 84, features: ["主动降噪", "多设备连接", "通话降噪", "佩戴舒适"], pros: "功能完整，价格在预算内", cons: "续航一般" },
  { id: "p3", name: "演示产品 C · 入门款", brand: "演示品牌丙", price: 699, performance: 70, features: ["主动降噪", "续航 30 小时以上"], pros: "价格低、续航长", cons: "无通话降噪，佩戴偏紧" },
];

export const DEFAULT_REVIEWS: ReviewSummary[] = [
  { productId: "p1", brandBackground: "演示设定：成熟音频品牌，售后网点多", rating: 4.6, positive: "降噪强、做工好", issues: "少量反馈耳罩夏季闷热", risk: "低" },
  { productId: "p2", brandBackground: "演示设定：新兴品牌，近两年快速增长", rating: 4.3, positive: "性价比高、连接稳定", issues: "部分反馈固件更新后偶发断连", risk: "中" },
  { productId: "p3", brandBackground: "演示设定：主打低价的电商品牌", rating: 3.9, positive: "便宜、续航长", issues: "做工与耐用性评价分化", risk: "高" },
];
