# 11-Stage Refactor Plan (Authoritative)

**Status:** Approved plan, pending Stage 1 execution. This file is the authoritative version of the plan. Any copy under `.cursor/plans/` is a working mirror only and must be kept in sync with this file, not the other way around.

**Governing documents (stored in-repo, authoritative copies):**
- [`docs/calculator/cursor-master-prompt-he.md`](../calculator/cursor-master-prompt-he.md) — process rules (originally supplied as `cursor_master_prompt_he.md`).
- [`docs/calculator/refactor-analysis-stage1-3-4-he.md`](../calculator/refactor-analysis-stage1-3-4-he.md) — data contracts, block architecture, case definitions, approved business decisions (originally supplied as `refactor_analysis_stage1_3_4_he(1).md`).

This plan supersedes the literal stage order in the master prompt only where explicitly noted below (Stage 1 scope, Stage 6/7 boundary, Stage 7/8 merge for case2). All other governing rules from the master prompt remain in force: no formula changes during architecture stages, empty-vs-zero preserved everywhere, no DOM in blocks/engine, stop-and-ask on business ambiguity, one small commit per completed+tested stage, update `docs/refactor-progress.md` at the end of every stage.

---

## Locked decisions (approval round)

- **Stage numbering:** `docs/STAGE_1_ARCHITECTURE_AUDIT.md` / `docs/STAGE_2_BASELINE.md` are treated as a completed **Phase 0** baseline (referenced, not rewritten). The 11 stages below start fresh, but Stage 1 is scoped as "audit & extend the existing baseline," not "build one from zero."
- **Test harness:** minimal `package.json` + Node's built-in `node --test`. No external test framework (no vitest/jest).
- **case2 testing:** case1/case3/case4 are covered by the automated headless suite. case2 is **not** given a jsdom shim — it is verified via a documented manual/browser checklist until its Stage 7 migration removes the DOM coupling, at which point it joins the automated suite.
- **Stage 7/8 merge:** case2's DOM decoupling happens inside its Stage 7 migration step. Stage 8 is narrowed to remaining global cleanup only.
- **Repo hygiene:** add `.gitignore` entries for `.DS_Store` and `js.zip`. Untrack the currently-tracked `.DS_Store` files. Do **not** delete `js.zip` — it is a personal export archive kept for sharing; it must simply be ignored by git and untouched by the refactor/test process.
- **Baseline scope:** expand now, using a compact risk-based matrix (not full combinatorial coverage): existing default happy path for all 4 cases; representative manual overrides for the purchase cases (case1/2/3); at least one monthly/capital deficit scenario; focused empty-vs-zero tests wherever a contract/resolver treats them differently; one save/load round-trip smoke test; one CSV export smoke test. Each fixture must document which case(s)/behavior it covers.
- **Authoritative copy:** this file (`docs/calculator/11-stage-refactor-plan.md`) is the authoritative plan going forward.

## Numeric tolerance policy (applies to every stage's regression comparisons)

A value pair `(actual, expected)` is considered matching when:

```text
|actual - expected| <= absoluteTolerance + relativeTolerance * max(|actual|, |expected|)
```

with `absoluteTolerance = 0.01` (1 agora) and `relativeTolerance = 1e-9`. The absolute term protects comparisons near zero (e.g. `deficit: 0`, `fundingGap: 0`) where a pure relative test would divide by zero or be meaningless; the relative term protects large currency values from floating-point reordering noise introduced by the new engine. Any failure outside this combined tolerance is treated as a real regression requiring investigation, never a reason to loosen the tolerance.

## Locked `unified-v1` business rules (binding for Stage 9; referenced from Stage 4/5 design so nothing contradicts them later)

1. `plannedEquity` remains a manual input (no auto-allocation-by-percentage in this phase).
2. `monthlyInvestment` is removed entirely on the `unified-v1` path (kept only on `legacy-v22` for compatibility).
3. Unused initial capital (after all initial capital uses) is invested automatically.
4. Every positive monthly remainder (`monthlyCashflowCapacity + monthly income − monthly expenses`) is invested automatically.
5. Future one-time capital events (e.g. moving cost, construction-index event) draw from available capital at their event month. Since capital is invested by default, this is realized in practice as a withdrawal from the capital-market account holding that balance.
6. No separate reserve/buffer account exists yet in this phase — explicitly deferred, not silently implied.
7. A monthly shortfall is a fit failure / warning under `unified-v1`. It is never automatically funded from capital.

## Old-save migration policy (binding for Stage 10)

- Existing `localStorage` saves must first continue to load and calculate in **`legacy-v22` compatibility mode**, with their original field values and original numeric results preserved exactly (no silent recompute under `unified-v1` semantics on load).
- Conversion of an old save to `unified-v1` is an **explicit, user-initiated action**, never automatic on load.
- That conversion must show an explicit warning that the conversion is lossy: per-scenario `monthlyInvestment` values cannot be losslessly merged into one global `monthlyCashflowCapacity`, so the user must review the converted value before relying on it.

---

## Stage 1 — Audit & Extend Existing Baseline (not "build from zero")

**Files read:** all of `js/**`, `app.js`, `index.html`, existing `docs/*.md`, `tests/fixtures/*`.
**Files created/changed:** `docs/refactor-progress.md` (new), `tests/fixtures/v22-regression-baseline.json` (extended), `.gitignore` (new).
**Data contracts affected:** none (read-only + fixture data).
**Must be preserved:** all current numeric outputs; existing `docs/STAGE_1_ARCHITECTURE_AUDIT.md` / `STAGE_2_BASELINE.md` content (not rewritten, only cross-referenced).

**Acceptance criteria:**
- `docs/refactor-progress.md` exists with the numbering reconciliation (Phase 0 = existing docs, Stages 1–11 = this plan), business decisions from this approval round, and a current stage status table.
- `.gitignore` added covering `.DS_Store` and `js.zip`; tracked `.DS_Store` files removed from git; `js.zip` left on disk untouched and untracked.
- Golden baseline fixture expanded per the locked risk-based matrix above (happy path ×4, manual overrides for case1/2/3, one deficit scenario, targeted empty-vs-zero cases, one save/load smoke test, one CSV smoke test), each entry documenting what it covers.
- Repo hygiene commit lands separately from the docs/fixture commit.
- No file under `js/` or `app.js` changed.

**Commit boundaries for Stage 1 (three separate commits, each shown for approval before it is made):**
- **Commit 0 — governing plan documents:** `docs/calculator/11-stage-refactor-plan.md`, `docs/calculator/cursor-master-prompt-he.md`, `docs/calculator/refactor-analysis-stage1-3-4-he.md`.
- **Commit A — repository hygiene only:** add `.gitignore` (`.DS_Store`, `js.zip`); `git rm --cached` the three currently-tracked `.DS_Store` files (`.DS_Store`, `js/.DS_Store`, `js/components/.DS_Store`). No deletion of `js.zip` from disk.
- **Commit B — progress documentation and baseline fixtures only:** `docs/refactor-progress.md` (new), `tests/fixtures/v22-regression-baseline.json` (extended).

## Stage 2 — Re-verify Data Contracts and Decisions

**Files read:** `js/contracts/*.js`, `js/inputs/*.js`, all four scenario modules, `scenario-data-reader.js`.
**Files changed:** `docs/refactor-progress.md` only (decision log), no source changes.
**Must be preserved:** current field names/shapes exactly.

**Acceptance criteria:**
- Every field in `refactor_analysis` contract tables re-confirmed against code with a pass/fail note (most already confirmed in the initial review — carry forward).
- `case2`'s dual-data-source issue (ScenarioData built but ignored except for `purchaseCosts`) explicitly logged with a remediation plan for Stage 4/7.
- `globals` / `monthlyTargetInvestment` duplication usage list finalized (which cases still depend on them).

## Stage 3 — Build the Regression Test Harness

**Files created:** minimal `package.json` (no external test framework), `tests/*.test.js` using Node's built-in `node --test` + `node:assert`.
**Files read:** all business components/scenarios, golden baseline fixture.
**Must be preserved:** must run against **current, unmodified** code first and pass, before any other stage touches calculation files.

**Acceptance criteria:**
- `npm test` (wrapping `node --test`) runs and reports pass/fail with no external test-framework dependency.
- Unit coverage for: `financePlan`, `mortgageStats`, `calcPurchaseCosts`, `calculateProperty`, rent helpers, `simulateInvestment`/investment-account.
- Full headless scenario coverage for **case1, case3, case4** (pure, DOM-independent already): `ScenarioInput` fixtures → `ScenarioResult`, diffed against the extended golden baseline within the combined tolerance.
- **case2** is explicitly out of the automated suite at this stage; instead, a documented manual/browser verification checklist is produced (steps to reproduce its golden-baseline numbers in the running app) and referenced from `docs/refactor-progress.md`. case2 joins the automated suite once Stage 7 removes its DOM coupling.
- Numeric tolerance policy implemented exactly as defined above (combined absolute + relative, not relative-only).
- Baseline file is never silently edited by a failing test run.

## Stage 4 — Harden Block and Effect Contracts

**Files created:** design doc only (no engine code yet) formalizing `initialCapitalUse`, `capitalEvent`, `monthlyFlow`, `terminalPosition` shapes from the analysis doc.
**Files read:** all scenario modules (to confirm every current side-effect maps cleanly to one of the four shapes).
**Must be preserved:** no behavior change; this is a specification stage.

**Acceptance criteria:**
- Every one-time cost currently pushed into a scenario's `events` array (`entryCosts`, `fundingGap`, `constructionAdd`, moving costs) is mapped to exactly one `capitalEvent` producer, with an explicit note on how double-counting is prevented once blocks own their own effects.
- Validation/diagnostics/warning shape defined, UI-independent.
- Stage 3 regression suite still passes (no code changed).

## Stage 5 — Registry and Declarative Case Definitions

**Files created:** `ScenarioDefinition` registry entries for case1–case4 (data only, per the analysis doc's sections `4.2`–`4.5`).
**Must be preserved:** definitions describe *current* legacy-v22 timing/behavior exactly, including case2's known quirks (whole-horizon appreciation, `mortgageStartMonth` independent of delivery).

**Acceptance criteria:**
- Four definitions reviewed against the block/dependency matrix in the analysis doc (section `5`).
- No engine exists yet to execute them — this stage produces data structures + review only.
- Stage 3 suite still green.

## Stage 6 — Shared Runner in `legacy-v22` Mode (Shadow/Parallel Verification Only)

**Files created:** Scenario Compiler / Dependency Resolver / Runner, `LegacyV22ResultAdapter`.
**Files read:** existing components (wrapped, not rewritten).
**Must be preserved:** `ScenarioResult` shape identical; all existing top-level keys present.

**Boundary rule (explicit):** Stage 6 builds and exercises the new engine **only in shadow/parallel verification mode**. The live application (`app.js` → `calculateScenarioFromInput` → existing scenario modules) remains the active execution path for every case, including case1. The new engine's output is computed and diffed against the existing path's output in tests/tooling only — it is never wired into `calculateSlot`/`calculateAll`, never rendered to the UI, and never becomes what the user actually sees. Production cutover of any case to the new engine does not start until Stage 7.

**Acceptance criteria:**
- New engine can execute case1 end-to-end via blocks wrapping existing functions and reproduce case1's golden baseline bit-for-bit (within the combined tolerance) when run in isolation (test/tooling context).
- Confirmed by code inspection: no change to `app.js`'s dispatch, no scenario module import swapped, no UI-visible behavior change.
- Stage 3 suite still green, unmodified (all four cases still computed via the pre-existing path).

## Stage 7 — Gradual Case Migration and Production Cutover (case1 → case4 → case3 → case2, case2 includes its own DOM decoupling)

**Order:** case1, case4, case3, then case2 **as one migration that also removes its direct DOM reads** (merging former Stage 8 scope for this case only).
**Must be preserved:** golden baseline per case, at each cutover.

**Boundary rule (explicit):** this is the stage where the new engine actually becomes the active execution path, one case at a time. Each case's cutover point is the moment `app.js` (or its Stage-8-cleaned successor) dispatches that case to the new engine instead of its legacy scenario module.

**Acceptance criteria (per case, repeated 4x):**
- Case fully driven by the new engine + its `ScenarioDefinition`, and `app.js`'s dispatch for that case now points at the new engine (production cutover, not shadow mode).
- Case's `ScenarioData`/`user`/`market` become its only inputs (no `globals`, no direct DOM reads for case2).
- Full regression suite green before moving to the next case.
- One commit per case cutover.

## Stage 8 — Remaining DOM/Business Logic Separation (global cleanup only)

**Scope narrowed** per the case2 merge above: retire `globals()`/`ScenarioInput.globals`, and audit for any remaining direct DOM reads or DOM-module imports in business/engine code outside UI/Storage/CSV layers. `app.js`'s assumptions-table build/apply **will** be moved into the UI layer as part of this stage — no "if feasible" hedge. If a specific piece genuinely cannot move in this stage, it must be recorded as explicit, named technical debt in `docs/refactor-progress.md` (what it is, why it's blocked, which future stage owns it), not silently left in place.

**Audit method (explicit, not keyword-based):** identify DOM coupling by tracing actual dependencies, not broad string/keyword greps (a keyword match on `raw` would false-positive on unrelated identifiers and false-negative on renamed or aliased imports). Concretely:
- For every file under business/engine scope (`js/components/**`, `js/scenarios/**`, `js/results/**`, the new engine modules), inspect its `import` statements and confirm none import from `js/core/dom.js` or reference `document`/`window` directly.
- For every exported function in that scope, confirm its parameters are plain data (contracts), not DOM nodes, ids, or callbacks that read the DOM.
- Any exception found must be listed by file + function name with a resolution plan, not waved through.

**Acceptance criteria:**
- Import-graph/dependency audit (as described above) confirms zero DOM-module imports and zero `document`/`window` references in business/engine scope.
- Any item that cannot be fully separated in this stage is recorded as explicit technical debt (file, function, reason, owning future stage) — not omitted, not hedged.
- Full regression suite green.

## Stage 9 — Add `unified-v1` Funding Policy (parallel to `legacy-v22`)

**Files created:** `unified-v1` policy implementation, kept alongside `legacy-v22`.
**Must be preserved:** `legacy-v22` untouched and still the default/active policy; `unified-v1` is opt-in only at this stage.
**Governing rules:** the seven locked `unified-v1` business rules above are binding and must be implemented exactly as stated (manual `plannedEquity`, no `monthlyInvestment`, auto-invest of unused capital, auto-invest of positive monthly remainder, capital events draw from available capital at their event month, no reserve account yet, monthly shortfall is fit-failure/warning only).

**Acceptance criteria:**
- All seven locked rules implemented and each traceable to a specific code location in the review notes.
- `monthlyInvestment` removed only on the `unified-v1` path.
- Monthly deficit surfaces as a validation failure/warning, not auto-financed from capital, on `unified-v1`.
- Explicit sign-off recorded for each case where `unified-v1` default inputs newly surface a fit-failure that `legacy-v22` did not (e.g. case3's existing `monthsOver: 85`).
- `legacy-v22` regression suite remains 100% green throughout.

## Stage 10 — UI, Storage, and Export Update

**Files changed:** `index.html`, `js/ui/*`, `js/storage/*`, `js/storage/csv-export.js`.
**Must be preserved:** old saved-data structure still loadable via migration path; CSV/print compatibility via adapters where needed.
**Governing migration policy:** the locked old-save migration policy above is binding — legacy loads stay in `legacy-v22` compatibility mode with original values/results untouched; conversion to `unified-v1` is an explicit user action gated behind a visible lossy-conversion warning (per-scenario `monthlyInvestment` → single global `monthlyCashflowCapacity` cannot be done losslessly).

**Acceptance criteria:**
- Three global inputs (`horizonYears`, `totalAvailableCapital`, `monthlyCashflowCapacity`) live in UI.
- Old localStorage saves load and calculate identically to before (in `legacy-v22` mode) with no forced/implicit conversion.
- A distinct, explicit "convert to unified-v1" action exists, shows the lossy-conversion warning, and only then produces `unified-v1` inputs.
- CSV export verified against updated fixture set.

## Stage 11 — Final Regression, Architecture Review, Cleanup

**Cleanup scope (explicit limit):** Stage 11 may remove only code that is **proven unreachable and unnecessary for both `legacy-v22` and `unified-v1`** — e.g., a scenario module or Adapter path with no remaining caller under either policy. Code that is merely superseded-in-the-common-case but still reachable via any supported path (including old-save `legacy-v22` compatibility mode) is not removed in this stage.

**Acceptance criteria:**
- Full suite green for both policies.
- `legacy-v22` matches golden baseline exactly (within the combined tolerance).
- `unified-v1` matches the approved new business spec (the seven locked rules).
- Explicit search performed and documented for: money created/destroyed without source, double-counted one-time events, hidden DOM dependencies, duplicated formulas.
- Every removal candidate is justified in `docs/refactor-progress.md` with proof of unreachability under both policies before deletion.

---

## Cross-cutting rules for every stage

- Present the pre-stage checklist (purpose, files read, files to change, contracts affected, behaviors preserved, risks, tests, rollback) and get explicit approval before writing any code for that stage.
- One small commit per completed + tested stage.
- Update `docs/refactor-progress.md` at the end of every stage with what changed, test results, deviation from golden baseline (must be none unless approved), and the next exact action.
