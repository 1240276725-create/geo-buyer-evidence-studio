import type { ConsumerNeeds, ConsumerProduct, ReviewSummary } from "./consumer-data";

export type ProductScore = {
  product: ConsumerProduct;
  needMatch: number;
  priceScore: number;
  reviewScore: number;
  total: number;
  withinBudget: boolean;
  missing: string[];
};

const WEIGHTS: Record<ConsumerNeeds["priority"], [number, number, number, number]> = {
  // need match, performance, price, reviews
  价格: [0.3, 0.2, 0.35, 0.15],
  性能: [0.3, 0.35, 0.15, 0.2],
  口碑: [0.3, 0.2, 0.15, 0.35],
};

/** Deterministic demo scoring: 0-100 per dimension, weighted by the user's priority. */
export function scoreProducts(needs: ConsumerNeeds, products: ConsumerProduct[], reviews: ReviewSummary[]): ProductScore[] {
  const [wNeed, wPerf, wPrice, wReview] = WEIGHTS[needs.priority];
  return products
    .map((product) => {
      const missing = needs.mustHave.filter((f) => !product.features.includes(f));
      const needMatch = needs.mustHave.length ? Math.round(((needs.mustHave.length - missing.length) / needs.mustHave.length) * 100) : 100;
      const withinBudget = product.price <= needs.budget;
      const priceScore = withinBudget ? 100 : Math.max(0, Math.round(100 - ((product.price - needs.budget) / Math.max(needs.budget, 1)) * 200));
      const review = reviews.find((r) => r.productId === product.id);
      const reviewScore = review ? Math.round((review.rating / 5) * 100) : 0;
      const total = Math.round(needMatch * wNeed + product.performance * wPerf + priceScore * wPrice + reviewScore * wReview);
      return { product, needMatch, priceScore, reviewScore, total, withinBudget, missing };
    })
    .sort((a, b) => b.total - a.total);
}
