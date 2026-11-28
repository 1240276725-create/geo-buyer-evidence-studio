import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import {
  DEFAULT_NEEDS,
  DEFAULT_PRODUCTS,
  DEFAULT_REVIEWS,
  type ConsumerNeeds,
  type ConsumerProduct,
  type ReviewSummary,
} from "./consumer-data";

type ConsumerWorkspace = {
  needs: ConsumerNeeds;
  setNeeds: (v: ConsumerNeeds) => void;
  products: ConsumerProduct[];
  setProducts: (v: ConsumerProduct[]) => void;
  reviews: ReviewSummary[];
  setReviews: (v: ReviewSummary[]) => void;
  /** Needs exactly as received from the latest B-side sync; C can adjust needs but restore these. */
  syncedNeeds: ConsumerNeeds | null;
  setSyncedNeeds: (v: ConsumerNeeds | null) => void;
};

const Ctx = createContext<ConsumerWorkspace | null>(null);

/** Consumer flow state, separate from the enterprise workspace so the two flows never mix. */
export function ConsumerProvider({ children }: { children: ReactNode }) {
  const [needs, setNeeds] = useState<ConsumerNeeds>(() => ({ ...DEFAULT_NEEDS, mustHave: [...DEFAULT_NEEDS.mustHave] }));
  const [products, setProducts] = useState<ConsumerProduct[]>(() => DEFAULT_PRODUCTS.map((p) => ({ ...p, features: [...p.features] })));
  const [reviews, setReviews] = useState<ReviewSummary[]>(() => DEFAULT_REVIEWS.map((r) => ({ ...r })));
  const [syncedNeeds, setSyncedNeeds] = useState<ConsumerNeeds | null>(null);
  const value = useMemo(() => ({ needs, setNeeds, products, setProducts, reviews, setReviews, syncedNeeds, setSyncedNeeds }), [needs, products, reviews, syncedNeeds]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useConsumer() {
  const c = useContext(Ctx);
  if (!c) throw new Error("Consumer provider missing");
  return c;
}
