import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import {
  DEFAULT_NEEDS,
  DEFAULT_PRODUCTS,
  DEFAULT_REVIEWS,
  type ConsumerNeeds,
  type ConsumerProduct,
  type ReviewSummary,
} from "./consumer-data";
import type { ResearchMode, SearchPlatform, SearchResult } from "./search-research";

export type SearchState = { mode: ResearchMode; platforms: SearchPlatform[]; need: Record<ResearchMode, string>; results: Record<ResearchMode, SearchResult[]>; returnedAt: string };
const DEFAULT_SEARCH: SearchState = { mode: "b2b", platforms: ["ChatGPT", "Google AI"], need: { b2b: "", b2c: "" }, results: { b2b: [], b2c: [] }, returnedAt: "" };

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
  search: SearchState;
  setSearch: (v: SearchState) => void;
};

const Ctx = createContext<ConsumerWorkspace | null>(null);

/** Consumer flow state, separate from the enterprise workspace so the two flows never mix. */
export function ConsumerProvider({ children }: { children: ReactNode }) {
  const [needs, setNeeds] = useState<ConsumerNeeds>(() => ({ ...DEFAULT_NEEDS, mustHave: [...DEFAULT_NEEDS.mustHave] }));
  const [products, setProducts] = useState<ConsumerProduct[]>(() => DEFAULT_PRODUCTS.map((p) => ({ ...p, features: [...p.features] })));
  const [reviews, setReviews] = useState<ReviewSummary[]>(() => DEFAULT_REVIEWS.map((r) => ({ ...r })));
  const [syncedNeeds, setSyncedNeeds] = useState<ConsumerNeeds | null>(null);
  const [search, setSearch] = useState<SearchState>(DEFAULT_SEARCH);
  const value = useMemo(() => ({ needs, setNeeds, products, setProducts, reviews, setReviews, syncedNeeds, setSyncedNeeds, search, setSearch }), [needs, products, reviews, syncedNeeds, search]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useConsumer() {
  const c = useContext(Ctx);
  if (!c) throw new Error("Consumer provider missing");
  return c;
}
