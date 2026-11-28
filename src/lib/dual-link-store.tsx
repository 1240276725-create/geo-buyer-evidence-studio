import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { BrandBrief, BuyerSearchResult } from "./dual-link";

type Link = {
  brief: BrandBrief | null;
  setBrief: (b: BrandBrief | null) => void;
  results: BuyerSearchResult[];
  setResults: (r: BuyerSearchResult[]) => void;
  returnedAt: string;
  setReturnedAt: (v: string) => void;
};
const Ctx = createContext<Link | null>(null);

/** The only bridge between brand (B) and consumer (C) flows: explicit sync packets keyed by project id. */
export function DualLinkProvider({ children }: { children: ReactNode }) {
  const [brief, setBrief] = useState<BrandBrief | null>(null);
  const [results, setResults] = useState<BuyerSearchResult[]>([]);
  const [returnedAt, setReturnedAt] = useState("");
  const value = useMemo(() => ({ brief, setBrief, results, setResults, returnedAt, setReturnedAt }), [brief, results, returnedAt]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useDualLink() {
  const c = useContext(Ctx);
  if (!c) throw new Error("Dual link provider missing");
  return c;
}
