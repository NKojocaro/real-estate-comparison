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

## Stage 2 — Re-verify Data Contracts and Decisions

**Files read:** `js/contracts/{scenario-data,scenario-result,user-inputs,scenario-input,market-data}.js`, `js/inputs/{scenario-data-reader,market-data,user-inputs}.js`, `js/scenarios/{residential-purchase,off-plan-purchase,investment-property,rent-and-invest}.js`.
**Files changed:** this file only. No source code touched.

### Contract re-verification result

Every field in every contract table in `docs/calculator/refactor-analysis-stage1-3-4-he.md` (§1.4 `UserInputs`, §1.4 `MarketData` — all 17 assumptions + 2 derived monthly rates, §1.5 `ScenarioData` groups `property`/`financing`/`purchaseCosts`/`investment`/`residentialRent`/`rentalIncome`/`moving`/`delivery`/`temporaryHousing`, §1.6 `ScenarioInput`, §1.7 `ScenarioResult` core + transitional fields) was re-confirmed against the current code. **No mismatches found.** All field names, shapes, and fallback behaviors match exactly. The previously-noted same-name-but-different-group collision (`purchaseCosts.extraCosts` vs. `moving.extraCosts`) is already documented in the analysis doc and is not a new finding.

### case2 dual-data-source issue — confirmed with exact scope, remediation logged

`off-plan-purchase.js` receives a fully-built `scenarioData` (`property`, `financing`, `purchaseCosts`, `delivery`, `temporaryHousing`, `investment`) but only actually consumes `scenarioData.purchaseCosts` (via `calcPurchaseCosts`). Every other group — `property`, `financing`, `delivery`, `temporaryHousing` — is built by `scenario-data-reader.js` and then silently ignored; the module independently re-reads the identical DOM fields itself via `getSlotVal`/`getSlotRaw`/`hasInput`. It also reads `monthlyTargetInvestment` from the top-level `scenarioInput.monthlyTargetInvestment` (DOM-derived in `app.js`) rather than from `scenarioData.investment`.

**Remediation plan:** unchanged from the Stage 1 finding — deferred to case2's Stage 7 migration. At that point case2 must be switched to consume `scenarioData` exclusively (dropping its internal `getSlotVal`/`getSlotRaw`/`hasInput` reads for `property`/`financing`/`delivery`/`temporaryHousing`, and reading `monthlyInvestment` from `scenarioData.investment` like case1/case3/case4 already do) as part of that same migration step, not before.

### `globals` / `monthlyTargetInvestment` duplication — usage finalized

| Field | case1 | case2 | case3 | case4 |
|---|---|---|---|---|
| `scenarioInput.globals` | not used | **used** (`g`) | not used | **used** (`g`) |
| top-level `scenarioInput.monthlyTargetInvestment` | not used | **used** (only consumer) | not used | not used |

- case1 and case3 already exclusively use `scenarioData.investment.monthlyInvestment` and `user`/`market` directly — no duplication remains for them.
- Top-level `scenarioInput.monthlyTargetInvestment` is a **transitional case2 duplicate** of `scenarioData.investment.monthlyInvestment`, kept only because case2 still reads it directly; it is removed when case2 is migrated (Stage 7) to consume `scenarioData.investment` directly like the other three cases.
- `scenarioData.investment.monthlyInvestment` itself remains for **`legacy-v22` compatibility** across all cases and is removed only on the **`unified-v1`** path (where all monthly surplus is invested automatically, per §2.2 of the analysis doc), independent of case2's migration.
- `globals` remains a **transitional case2/case4 dependency** (both still read `scenarioInput.globals` as `g` instead of `user`/`market` directly) and is retired during case2's/case4's engine migration and the later global-cleanup stage (Stage 8), not by `unified-v1` itself.

No risks, no test changes, no rollback needed (read-only verification stage).

---

## Stage 3 — Build the Regression Test Harness

**Files created:** `package.json`; `tests/helpers/{tolerance,fixture-loader,field-maps,build-scenario-data}.js`; `tests/unit/{finance-plan,mortgage,purchase-costs,property,rent-helpers,investment-simulation}.test.js`; `tests/scenarios/{case1,case3,case4}.test.js`; `docs/case2-manual-verification.md`.
**Files changed:** this file only (this section).
**Files explicitly not touched:** `tests/fixtures/v22-regression-baseline.json`, anything under `js/`, `app.js`, `index.html`, `styles.css`.

### Result

`PATH="/usr/local/bin:$PATH" npm test` (Node `v24.18.0`, npm `11.16.0`, both confirmed available from the user's Cursor integrated terminal): **35/35 tests pass, 0 failures.**

- Unit coverage: `financePlan`, `pmt`/`loanBalance`/`mortgageStats`, `calcPurchaseCosts`, `calculateProperty`, `avgGrowing`/`defaultMoves`/`oneTimeEventsFromMoving`/`calculateRentPaid`/`calculateRentalIncome`, `simulateInvestment` + `investment-account`.
- Scenario coverage (headless, DOM-independent): case1 (default + 4 risk-matrix fixtures: manual override, deficit, both empty-vs-zero pairs), case3 (default + manual override), case4 (default) — all driven through the real, unmodified scenario functions via hand-built `ScenarioInput`/`ScenarioData`, diffed against `tests/fixtures/v22-regression-baseline.json` within the combined absolute+relative tolerance (`tests/helpers/tolerance.js`).
- case2 remains explicitly out of the automated suite (still DOM-coupled per the Stage 2 finding); `docs/case2-manual-verification.md` documents manual reproduction steps for case2, the save/load round-trip UI, CSV export UI, and UI-generated warnings, with an explicit automated-vs-manual coverage table.
- No test-only warning-generation logic was created; `warnings`/`warningCount`/`calculatedFields` are excluded from automated comparison (documented reasons in `tests/helpers/field-maps.js`) because they are built by `app.js`'s orchestration layer, not by the pure scenario functions.
- The fixture loader (`tests/helpers/fixture-loader.js`) resolves the fixture path via `import.meta.url`, not `process.cwd()`, and only reads the file — confirmed no write path exists, and the fixture file's diff is empty after the full run (see below).
- Numeric comparisons explicitly reject `NaN`/non-finite values (`tests/helpers/tolerance.js`); `deficitReasons` and other non-numeric fields use exact/deep equality, never tolerance.
- Field coverage is an explicit, structured mapping per case type (`tests/helpers/field-maps.js`); any fixture field not in that mapping fails the test loudly instead of being silently skipped.

### Investigation: case3's `moveCountUsed`/`moveTotal` fixture fields

**Trigger:** the first test run failed with `case3 default fixture field "moveCountUsed" is not mapped for case type "case3"` — the explicit-mapping guard in `tests/helpers/field-maps.js` correctly caught a fixture field with no corresponding production output, rather than silently comparing or skipping it.

**Sources examined:** `docs/STAGE_1_ARCHITECTURE_AUDIT.md`, `docs/STAGE_2_BASELINE.md` (neither documents these fields or any details→top-level adapter); full git history (`git log --oneline --all`: only `f578a13`→`8bae5cc`→`dfdc207`→`465b364`→`ab1cd64` exist; `git show f578a13:tests/fixtures/v22-regression-baseline.json` confirms `moveCountUsed`/`moveTotal` were present in case3's results at the very first commit); `js/scenarios/investment-property.js` (current); `app.js`'s case3 branch (current, unchanged since `f578a13`); `real_estate_comparison_he_v22.html` (the retained, unmodified original pre-modularization single-file app — lines 374–375).

**Finding:** In both the current modular code and the original pre-modularization legacy file, case3 sets `moveCount`/`moveTotal` only on an internal `details` object; `setCalc('moveCountUsed', ...)`/`setCalc('movingTotal', ...)` are called for **case4 only**, never case3, in either version. No production path — current or historical — has ever returned these at the top level for case3. The fixture's values (`moveCountUsed: 2`, `moveTotal: 50000`) exactly equal `details.moveCount`/`details.moveTotal` for case3's default inputs (`moveCost 25000 × defaultMoves(10)=2 = 50000`), and the hybrid naming (case4's `moveCountUsed` label paired with `details`'s internal `moveTotal` name, not case4's real `movingTotal`) indicates these were manually copied from the internal `details` trace object during original fixture capture, not read from any returned/displayed field.

**Conclusion:** this is a **fixture-mapping clarification, not a calculation regression**. The original fixture's numeric values remain correct (for `details.moveCount`/`details.moveTotal`) and were **not modified**. `tests/helpers/field-maps.js` now explicitly excludes `moveCountUsed`/`moveTotal` from case3's automated top-level comparison, with the full evidence above recorded in a code comment. `tests/fixtures/v22-regression-baseline.json` was not touched.

### Verification

- `git diff --stat -- tests/fixtures/v22-regression-baseline.json js/ app.js index.html styles.css` is empty — confirmed zero change to the golden baseline or any source file for the whole of Stage 3.
- Full suite re-run after the field-maps fix: 35/35 pass.

---

## Stage 4 — Harden Block and Effect Contracts

**Files created:** `docs/calculator/stage4-block-contracts.md`.
**Files changed:** this file only (this section).
**Files explicitly not touched:** anything under `js/`, `app.js`, `index.html`, `styles.css`, `tests/`, or `docs/calculator/refactor-analysis-stage1-3-4-he.md`.

### Result

Created the specification-only design document formalizing the four effect shapes (`initialCapitalUse`, `capitalEvent`, `monthlyFlow`, `terminalPosition`) plus `ValidationIssue`/`Diagnostic`/`Warning` shapes.

The design document incorporates the revised rules exactly:
- **Single ownership of Optional resolution:** Blocks resolve `OptionalNumber`/`OptionalRaw` in `prepare()`, preserving the existing distinction between an omitted value and explicit zero. The compiler does not pre-resolve.
- **Intended timing emitted by blocks:** Blocks emit intended timing (absolute non-negative months, potentially outside the horizon). The horizon behavior (clamping/intersection) is applied by consumers (e.g., the `legacy-v22` funding policy).
- **Independent case2 `mortgageStartMonth`:** `mortgageStartMonth` is independent and not derived from `deliveryMonth`. `temporaryHousing` and `bridgeFinancing` end at `deliveryMonth`, and `property` maintenance begins at `deliveryMonth`.
- **Duplicate detection:** Uses stable effect identity and producer ownership. Categories remain semantic classification values, not global uniqueness keys.
- **Validation semantics:** `severity: 'error'` blocks execution; `severity: 'warning'` does not block execution.

### Verification

- Re-ran the existing test suite (`PATH="/usr/local/bin:$PATH" npm test`) after the documentation changes.
- **35/35 tests pass, 0 failures.**
- Confirmed zero source-code diff: `git diff --stat -- tests/ js/ app.js index.html styles.css` is empty.
