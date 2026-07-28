# Refactor Progress Log

Authoritative plan: `docs/calculator/11-stage-refactor-plan.md`.
Governing instructions: `docs/calculator/cursor-master-prompt-he.md`.
Authoritative specification: `docs/calculator/refactor-analysis-stage1-3-4-he.md`.

This file is updated at the end of each stage with what was done, how it was verified, and any findings that affect later stages. It is not a duplicate of the plan — it is the record of actual execution.

---

## Stage 0 (pre-existing baseline, not part of this log's authorship)

Confirmed during the pre-implementation audit: the codebase already contains contract-based scaffolding (`js/contracts/*.js`, `js/inputs/scenario-data-reader.js`, `js/scenarios/*.js`) predating this plan, documented under the old numbering in `docs/STAGE_1_ARCHITECTURE_AUDIT.md` and `docs/STAGE_2_BASELINE.md`. This existing work is treated as "Phase 0" — the starting point for the 11-stage plan, not something this plan re-does. See the plan document for the full reconciliation.

## Commit 0 — governing plan documents

- Hash: `8bae5cc`
- Files: `docs/calculator/11-stage-refactor-plan.md`, `docs/calculator/cursor-master-prompt-he.md`, `docs/calculator/refactor-analysis-stage1-3-4-he.md`
- No source code touched.

## Commit A — repository hygiene

- Hash: `dfdc207`
- Files changed:
  - `.gitignore` (new) — ignores `.DS_Store` and `js.zip`
  - `.DS_Store` (removed from tracking, `git rm --cached`)
  - `js/.DS_Store` (removed from tracking, `git rm --cached`)
  - `js/components/.DS_Store` (removed from tracking, `git rm --cached`)
- `js.zip` was left untouched on disk and is not tracked (matched by `.gitignore`).
- No file under `js/`, `app.js`, `index.html`, or `styles.css` was touched.
- Verification: `git status --short` after the commit shows a clean tree except for the still-untracked (now ignored) `.DS_Store` files under `docs/` and `tests/`, which were explicitly left alone per instructions (no deletion of working-tree `.DS_Store` files).

## Commit B — progress documentation and golden baseline extension

- Files changed:
  - `docs/refactor-progress.md` (new, this file)
  - `tests/fixtures/v22-regression-baseline.json` (extended with a new `riskMatrixFixtures` section; the pre-existing `activeDefaults`/`cases`/`comparisons`/`identityChecks` sections were **not modified**)
- No file under `js/`, `app.js`, `index.html`, or `styles.css` was touched.

### How the new fixture values were derived

**Important environmental finding:** Node.js is not available in the sandboxed shell used for this session (`node: command not found`, no installation found under common paths). This has no impact on Stage 1 itself, but it is a risk for Stage 3 (the plan currently assumes `node --test` for the regression harness) — flagged here for review before Stage 3 begins, rather than silently working around it.

Because Node was unavailable, the new fixture values were derived by actually running the **real, unmodified application code in a real browser**, which is arguably a more literal reading of "derive from the current running application" than a standalone script would have been:

1. A local static file server was started (`python3 -m http.server`) to serve the existing `index.html`/`app.js`/`js/` files unmodified (browser navigation to `file://` URLs is not permitted by the tooling; a local HTTP origin was required for ES module imports to work the same way they do for the user).
2. The app was opened in a real browser tab. Its default state was confirmed to reproduce the existing baseline `case1`/`case3`/`case4` `netWorth` values exactly before any new fixture was captured.
3. For **case1** and **case3** (already DOM-independent per the Phase 0 migration): the real modules (`js/contracts/*.js`, `js/scenarios/residential-purchase.js`, `js/scenarios/investment-property.js`) were loaded via dynamic `import()` inside that live page context and invoked directly with hand-built `ScenarioInput`/`ScenarioData` objects, using the exact same warning/normalization logic as `app.js`'s `calculateScenarioFromInput`. This is the real production code, executed in the real running application's context — not a reimplementation.
4. For **case2** (confirmed DOM-coupled — see Stage 1 pre-check finding below): slot 2 was actually switched to `case2` via the real `changeSlotType(2)` handler, override fields were set directly on the real rendered form inputs, and the real `window.calculateAll()` was called to obtain the exact `ScenarioResult` the running application would produce. Slot 2 was restored to its default `case3` configuration afterward, and its default `netWorth` was re-verified to match the existing baseline exactly (`1881367.9976506932`) before capturing the CSV fixture.
5. For the **save/load round-trip smoke test**: `collectData()`/`applyData()` (the real, unmodified functions from `js/storage/app-storage.js`) were called directly, bypassing only the `alert()`/`confirm()` dialogs in the `saveData()`/`loadData()` wrappers (which would block headless automation). A field was mutated, recalculated (confirmed different), then restored via `applyData()`, and the recalculated result was confirmed to exactly match the original baseline.
6. For the **CSV export smoke test**: `URL.createObjectURL` and `HTMLAnchorElement.prototype.click` were temporarily monkey-patched in the live page to capture the `Blob` that the real, unmodified `window.exportCsv()` produces, instead of letting it trigger a real file download. The captured CSV text is the literal output of the production code.

None of steps 3–6 modified any file in the repository; all interaction happened at runtime in a temporary browser tab against a temporary local static file server, which was shut down after capture.

### New fixtures added (`riskMatrixFixtures` in `tests/fixtures/v22-regression-baseline.json`)

| Fixture | Covers |
|---|---|
| `case1_manual_override` | `financing.manualMortgage` (OptionalRaw) + `financing.manualPayment` (OptionalNumber) overrides, no deficit |
| `case1_deficit` | Real monthly account depletion → capital deficit (distinct from an upfront funding-gap-only deficit), `deficitReasons` aggregation, `monthsOver`/`maxMonthlyOver`/`totalMonthlyOver` |
| `case3_manual_override` | `rentalIncome.manualVacancy` + `rentalIncome.manualRentTax` (OptionalNumber overrides of market-level rental assumptions) |
| `case2_manual_override` | Representative manual override for the one remaining DOM-coupled case (financing overrides + construction-index deficit event), captured via the real running UI |
| `case1_emptyzero_brokerPct` | OptionalNumber empty (→ market fallback) vs. explicit zero (→ true zero), paired |
| `case1_emptyzero_manualMortgage` | OptionalRaw empty (→ plan fallback) vs. `'0'` (→ real zero-financing override), the most fragile empty-vs-zero case identified in the pre-implementation review |
| `save_load_roundtrip_smoke` | `collectData()`/`applyData()` round-trip fidelity |
| `csv_export_smoke` | `exportCsv()` row-mapping and rounding, against the default three-scenario state |

All values are raw (unrounded) floating-point outputs of the real code except where the source itself rounds (CSV export). No value in this extension was hand-calculated or estimated.

### Verification performed

- `python3 -c "import json; json.load(...)"` confirms the extended fixture file is syntactically valid JSON.
- The case2 default-state `netWorth` (`1881367.9976506932`) and the case1 default-state `netWorth` (`2131855.492736039`) were both re-derived live during this session and match the pre-existing baseline exactly, confirming the running application's behavior has not drifted from the existing golden baseline.
- **Zero source-code diff:** `git diff` for this stage touches only `.gitignore`, three removed `.DS_Store` blobs, `docs/refactor-progress.md`, and `tests/fixtures/v22-regression-baseline.json`. No file under `js/`, `app.js`, `index.html`, or `styles.css` was modified.

### Findings carried forward to later stages

- **Node.js unavailable in this sandboxed shell** — flag before Stage 3; the regression harness may need `node` provided via a different mechanism, or an alternative runner.
- **case2 dual-source risk reconfirmed** — `off-plan-purchase.js` still reads the DOM directly and ignores most of the `ScenarioData` built for it. This is unchanged from the pre-implementation finding and remains scheduled for remediation as part of case2's Stage 7 migration.

---

## Stage 2

_Not yet started._
