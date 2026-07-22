# Stage 2 Architecture Baseline (ARCHITECTURE BASELINE V1)

## Status

This document is the **current architecture baseline** after Stage 2 engineering work and the approved LOW-risk cleanup.

Numerical and UI behaviour remain Version 22–compatible. The trusted regression reference is `tests/fixtures/v22-regression-baseline.json`.

For the historical Stage 1 extraction state, see `docs/STAGE_1_ARCHITECTURE_AUDIT.md` (do not rewrite that file).

---

## What Stage 2 completed

- **Contracts:** `UserInputs`, `MarketData`, `ScenarioData`, `ScenarioInput`, `ScenarioResult`
- **Scenarios:** case1, case3, and case4 calculate from `ScenarioData` / user / market (DOM-independent)
- **case2:** intentionally deferred Legacy (`docs/CASE2_DEFERRED.md`); still operational for compatibility
- **Purchase costs:** pure component (no DOM)
- **Calculation entry:** `calculateScenarioFromInput(scenarioInput)` → `ScenarioResult` (no DOM writes)
- **UI boundary:** `calculateSlot` builds `ScenarioInput` from the form, then calls the pure entry
- **Presentation:** `applyScenarioPresentation` maps `calculatedFields` and `warnings` from `ScenarioResult`
- **Break-even:** data-driven on `ScenarioInput` copies; no DOM mutation
- **Regression:** V22 fixture values verified at full precision for case1–case4 and break-even

---

## Runtime flow

1. Input readers build `UserInputs`, `MarketData`, and per-slot `ScenarioData`
2. `calculateSlot` / `calculateAll` assemble `ScenarioInput` and call `calculateScenarioFromInput`
3. Scenario modules compose business components and return domain results
4. Orchestrator assembles `ScenarioResult` (including `calculatedFields` and `warnings`)
5. UI applies presentation, then renders cards / summary / comparison
6. Comparison requests break-even with the stored `ScenarioInput` and `calculateScenarioFromInput`

---

## Layer ownership

| Layer | Responsibility |
|-------|----------------|
| Inputs / contracts | Explicit data shapes; DOM readers only at the UI boundary |
| Scenarios | Assemble components; no duplicate business formulas |
| Components | Own domain math |
| Results | Net worth, break-even (data-driven) |
| UI | Form, presentation mapping, results/comparison display |
| Storage | Persist/restore form values and assumption profiles |
| `app.js` | Orchestration, wiring, temporary `window.*` for inline HTML handlers |

---

## Intentional remaining transitional items

These are **not** defects; they are deferred or compatibility bridges:

- case2 Legacy / DOM-driven path until redesigned
- `window.*` exposure for inline HTML `onclick` handlers
- `globals()` flat merge and `ScenarioInput.globals` (used by transitional callers / case2)
- Warning output as HTML strings (not structured `warningData`)
- Storage key fallbacks for older saved data
- Assumptions-table build still orchestrated from `app.js`

---

## Baseline rule

Treat this document as **ARCHITECTURE BASELINE V1**.

Future business-model work should start from this baseline. Do not silently change V22 regression numbers. Do not revive DOM mutation in the calculation or break-even path.
