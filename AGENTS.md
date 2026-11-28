<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- All module data lives in `src/lib/workspace-store.tsx` (in-memory, demo defaults on refresh); why: one source keeps diagnosis, research, quotation and proposal in sync.
- Prices and metrics come only from deterministic functions in `src/lib/geo-calc.ts`; why: no AI-invented prices or numbers.
- The proposal page, copy text and HTML export all render from the section model in `src/lib/proposal.ts`; why: the three outputs can never diverge.
- Proposal models use current shared research questions and linked evidence; client notes are stored by locale and section in workspace snapshots; why: edits survive navigation without overwriting calculated metrics or prices.
- Service presentation translations live in `src/lib/service-labels.ts` and never mutate catalogue pricing or stored configuration; why: changing language must not change quoted amounts.
- Evidence rules (AI-metric claims need raw AI answers as direct evidence; indirect evidence never "supported") live in `evidenceRuleError`; why: industry reports must not prove brand AI metrics.
- Agents are simulated UI (`AgentRunDialog`) and must be labelled as such; why: no real search or model calls exist.
- The consumer flow (`/consumer/*`) uses its own in-memory store `src/lib/consumer-store.tsx` and deterministic scoring in `src/lib/consumer-calc.ts`; why: enterprise and consumer flows must never share data or outputs.
- B↔C linkage goes only through `src/lib/dual-link-store.tsx` explicit sync packets keyed by project+brand (`dual-link.ts`); synced candidates (brand + B competitors, unknown data = 待补充) and metrics/topics derive in `consumer-calc.ts` from current needs and priority; returned evidence uses the `c-link-` id prefix and is never "supported"; why: the two flows stay separate except for traceable, demo-labelled handoffs.
- `WorkspaceShell` picks enterprise or consumer navigation by the `/consumer` path prefix; why: each direction shows only its own modules.

- Diagnosis setup and multi-competitor report identities stay in the enterprise workspace store; why: switching languages or routes must not reset inputs or break shared report data.
- The AI product catalogue lives in `src/lib/diagnosis-platforms.ts`, and demo records are generated and counted in `geo-calc.ts`; why: product-level selections and traceable fixtures must not imply live integrations.
- `LanguageProvider` and `useLanguage` supply a reusable locale mechanism without mutating business values; why: translation must leave entered data and computed metrics unchanged.
- Platform logo assets originate from the MIT-licensed LobeHub icons catalogue and use asset pointers; why: previews and deployments share stable local asset references.
- Buyer research questions and sources are shared workspace records; explicit diagnosis sync stores immutable answer/metric snapshots and a report signature; why: research edits survive navigation and repeated sync cannot duplicate the same report.
- Buyer research synthesis and report export use `src/lib/buyer-research.ts` and only linked evidence; why: unknown, indirect and conflicting evidence cannot become unsupported facts, and no retrieval or model call is implied.

- Quotation and proposal apply scopeQuoteConfig before calculating displayed fees; why: legacy catalogue selections in snapshots must not produce hidden charges after the catalogue UI is removed.
- Client proposal sections are diagnosis, buyer research (including evidence), and pricing only; why: page, copy and exports must share the same three-part structure.
- Monitoring model selections live in QuoteConfig, independently of diagnosis targets; geo-calc owns provisional per-model weekly rates and service-labels renders their breakdown; why: scope changes, snapshots and proposal exports must share fees without changing diagnostic data.
- AI Search & Decision Research (`/consumer/research`) uses `src/lib/search-research.ts` for B2B/B2C cases, simulated answers and evidence conversion (`c-link-sr-` prefix, never "supported"); why: both modes share one flow while B2C never carries B2B-only analysis.
- Default enterprise demo case is Allshelter vs ClearSpan (US container shelters); why: the user chose a real brand case for demos, metrics stay labelled demo.
- The four C-side stages (`/consumer`, products, reviews, decision) render from `buildResearchContext` in `src/lib/research-context.ts`, derived from the mode, query, platforms and results set in `/consumer/research`; editing the query clears that mode's results; why: stages cannot show stale or cross-mode data.
