# Manual verification checklist (Stage 3)

This checklist covers behavior that is **not** in the automated `npm test` suite because it is DOM-coupled and/or produced only by `app.js`'s orchestration layer (`calculateScenarioFromInput`), not by a pure, importable production function. It exists so this coverage is tracked explicitly rather than silently dropped. Automated vs. manual coverage is summarized at the end.

Run these steps in the actual browser app (`index.html`) after any change, before merging, until the corresponding automated coverage exists (see "Moves to automated coverage when" per section).

## 1. case2 (off-plan purchase) — DOM-coupled scenario

**Moves to automated coverage when:** Stage 7 removes case2's direct DOM reads (`getSlotVal`/`getSlotRaw`/`hasInput` in `js/scenarios/off-plan-purchase.js`) in favor of consuming `scenarioData` exclusively, per the Stage 2 finding in `docs/refactor-progress.md`.

Steps, against `tests/fixtures/v22-regression-baseline.json`:

1. Open the app with default assumptions (risk profile "בסיס").
2. **Default case2** (`cases.case2`): set slot 2's type to "דירה על הנייר ואז מגורים", enter the values from `cases.case2.inputs`, click "חשב מחדש". Compare the slot's displayed net worth / real net / warnings and the detailed summary table row against `cases.case2.results`.
3. **case2 manual override** (`riskMatrixFixtures.case2_manual_override`): with slot 2 still on case2, enter the values from `riskMatrixFixtures.case2_manual_override.inputs` (note `manualMortgage: "1300000"`, `manualPayment: "7500"`). Recalculate. Compare against `riskMatrixFixtures.case2_manual_override.results`, including the two warning strings (housing-budget overage + deficit from the construction-index event).
4. Restore slot 2 to its default case3 configuration afterward if continuing other manual checks.

## 2. Save / load round-trip

**Moves to automated coverage when:** never fully — `saveData()`/`loadData()` are inherently browser/localStorage/DOM operations. (`collectData()`/`applyData()` themselves are already exercised programmatically — see `riskMatrixFixtures.save_load_roundtrip_smoke` in the fixture, captured live in Stage 1.) This section only covers the `alert()`-wrapped UI entry points, which cannot run headlessly.

Steps:

1. With the default state loaded, click "שמור בדפדפן" (save). Confirm the "הנתונים נשמרו בדפדפן" alert appears, then dismiss it.
2. Change a value (e.g. slot 1 price), click "חשב מחדש", confirm the result changes.
3. Click "טען שמירה" (load). Confirm the previously-saved values are restored and the recalculated result matches the original default-state `netWorth` values in `cases.case1/case3/case4`.
4. Optionally test the fallback keys (`realEstateCompareV18`/`V17`/`V16`) are only used when `V22` is absent — code inspection only, no fixture needed (unchanged legacy fallback, not exercised by this checklist).

## 3. CSV export

**Moves to automated coverage when:** never fully — `exportCsv()` triggers a real file download via `Blob`/anchor click, which is a browser-only side effect. (The row-mapping logic itself is already exercised — see `riskMatrixFixtures.csv_export_smoke`, captured live in Stage 1 by intercepting `URL.createObjectURL`.)

Steps:

1. With the default state loaded (case1/case3/case4 on slots 1–3), click "ייצוא CSV".
2. Open the downloaded `real_estate_comparison_v22.csv` and confirm its three data rows match `riskMatrixFixtures.csv_export_smoke.csvText` (rounded `netWorth`/`realNet`/`investmentNet`/`deficit`, plus `monthsOver`).

## 4. UI-generated warnings

**Moves to automated coverage when:** a pure, importable, production warning-generation function is extracted from `app.js`'s `calculateScenarioFromInput` (not yet done — the logic is currently inline and mixed with orchestration). Per the Stage 3 correction, this suite does **not** reimplement or duplicate that logic in test code.

Steps, for each of case1/case2/case3 (case4 has only two warning conditions and no financing-specific one):

1. Trigger the "financing exceeds bank max" warning: set `plannedEquity` low enough that the desired mortgage exceeds `bankMax` (75% LTV by default). Confirm the red "מימון" warning text appears.
2. Trigger the "manual payment significantly below Spitzer" warning: set `manualPayment` below 85% of the calculated payment. Confirm the "משכנתה" warning appears.
3. Trigger the "housing budget overage" warning: use `riskMatrixFixtures.case1_deficit` or `case3_manual_override` inputs (both already produce `monthsOver > 0`); confirm the "תקציב דיור" warning text and month/₪ figures match `results.warnings`.
4. Trigger the "deficit" warning: same fixtures (both have `deficit > 0`); confirm the "גירעון" warning text and the `deficitReasons` breakdown match `results.warnings`.

## Automated vs. manual coverage summary

| Area | Coverage |
|---|---|
| case1, case3, case4 core `ScenarioResult` numeric fields + `deficitReasons` | **Automated** (`tests/scenarios/case1.test.js`, `case3.test.js`, `case4.test.js`) |
| `financePlan`, `mortgageStats`, `calcPurchaseCosts`, `calculateProperty`, rent helpers, `simulateInvestment`/investment-account | **Automated** (`tests/unit/*.test.js`) |
| case2 (any input combination) | **Manual** (§1 above) — until Stage 7 |
| `warnings` / `warningCount` for any case | **Manual** (§4 above) — until a pure warning function is extracted |
| `calculatedFields` | **Not separately checked** — it is a deterministic re-projection of already-covered `plan`/`stats`/`purchase` fields for UI display; no independent business logic |
| save/load round-trip (`collectData`/`applyData`) | **Automated at the function level** (`riskMatrixFixtures.save_load_roundtrip_smoke`, captured Stage 1) + **manual** for the `alert()`-wrapped `saveData`/`loadData` UI entry points (§2 above) |
| CSV export row values | **Automated at the value level** (`riskMatrixFixtures.csv_export_smoke`, captured Stage 1) + **manual** for the actual download/file mechanism (§3 above) |
