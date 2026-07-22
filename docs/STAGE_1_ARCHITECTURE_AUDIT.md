# Stage 1 Architecture Audit

> **Historical document.** This audit describes the project at the end of Stage 1.
> Stage 2 is complete; see `docs/STAGE_2_BASELINE.md` for the current architecture baseline.
> Do not treat the “Items intentionally left for Stage 2” / “To be removed during Stage 2” sections as the live backlog — many of those items were completed in Stage 2.

## Purpose

This document certifies the completion state of Stage 1 of the Version 22 calculator migration: extraction of the former monolithic application into a modular architecture while preserving identical numerical and UI behaviour. It records the audited structure, remaining transitional items, and the approved starting point for Stage 2.

---

## Architecture Overview

The application entry point is `index.html` with `styles.css` and `app.js` (ES module). The original single-file backup (`real_estate_comparison_he_v22.html`) is retained unchanged. Runtime modules live under `js/`.

### Core

- `js/core/numbers.js` — parsing and formatting helpers.
- `js/core/dom.js` — thin DOM read/write helpers used by UI, inputs, and transitional calculation paths.

### Inputs

- `js/inputs/user-inputs.js` — reads base user parameters (`years`, equity, budgets).
- `js/inputs/market-data.js` — assumption definitions and active market assumption values.

### Business Components

Reusable domain calculators (no scenario assembly):

| Area | Module |
|------|--------|
| Mortgage | `js/components/mortgage.js` |
| Financing | `js/components/financing/finance-plan.js` |
| Purchase costs | `js/components/property/purchase-costs.js` |
| Property | `js/components/property/property.js` |
| Rent | `js/components/rent/rent-utils.js`, `rent-paid.js`, `rental-income.js` |
| Cashflow | `js/components/cashflow/investment-simulation.js` |
| Investment account | `js/components/investment/investment-account.js` |

### Scenarios

Four strategy modules that compose components (runtime case IDs `case1`–`case4` unchanged):

- `js/scenarios/residential-purchase.js`
- `js/scenarios/off-plan-purchase.js`
- `js/scenarios/investment-property.js`
- `js/scenarios/rent-and-invest.js`

### Results

- `js/results/net-worth.js` — final net worth / real net.
- `js/results/break-even.js` — break-even rent search used by comparison view.

### UI

- `js/ui/scenario-form.js` — scenario slot forms.
- `js/ui/calculated-fields.js` — calculated field and warning DOM writes.
- `js/ui/results-view.js` — result cards and summary table.
- `js/ui/comparison-view.js` — comparison cards/table and break-even display requests.
- `js/ui/quick-calculator.js` — floating calculator widget.
- `js/ui/event-bindings.js` — init wiring and input listeners.

### Storage

- `js/storage/app-storage.js` — full-state save / load / reset.
- `js/storage/assumption-profiles.js` — assumption profile persistence.
- `js/storage/csv-export.js` — CSV download of current results.

### Orchestration

`app.js` imports the layers above, holds shared orchestration state (`results`, type names), implements `calculateSlot` / `calculateAll`, configures modules, exposes temporary `window` handlers for inline HTML `onclick`, and starts the application.

---

## Stage 1 Completion Checklist

| Section | Status | Notes |
|---------|--------|--------|
| Core | COMPLETE | Numbers and DOM helpers extracted and in use. |
| Inputs | COMPLETE | User inputs and market data modules exist; values still read from DOM by design for Stage 1. |
| Business Components | COMPLETE | Financing, mortgage, property, purchase costs, rent, cashflow, investment account separated. |
| Scenarios | COMPLETE | Four scenarios extracted; assembly no longer duplicated inside `calculateSlot`. |
| Results | COMPLETE | Net worth and break-even modules own those calculations. |
| UI | COMPLETE | Form, calculated fields, results, comparison, quick calculator, and event bindings extracted. |
| Storage | COMPLETE | App state, profiles, and CSV export extracted. |
| app.js | PARTIAL | Functions as orchestrator; still holds transitional DOM dispatch, assumptions-table wiring, and `window` compatibility. |

---

## app.js Responsibilities

### Current orchestration

- Import and wire core, inputs, components, scenarios, results, UI, and storage.
- Hold `results`, `slotCount`, and `typeNames`.
- Implement `globals()`, `calculateSlot()`, and `calculateAll()`.
- Dispatch each slot to exactly one scenario module (`case1`–`case4`).
- Configure UI/storage modules with required callbacks.
- Register application startup via `registerDomReady()`.

### Temporary transitional responsibilities

- Read slot type/name and selected slot fields from the DOM inside `calculateSlot`.
- Apply `setCalc` / `setWarn` after scenario calculation.
- Build and apply the assumptions table UI (`buildAssumptions`, `scenarioValue`, `applyScenarioToUsed`).
- Expose handlers on `window` for existing inline HTML `onclick` attributes.
- Retain helper stubs such as `getSlotVal` / `optional` for orchestration and break-even wiring.

### Items intentionally left for Stage 2

- Replace DOM-based scenario/input reading with explicit data contracts.
- Remove or narrow the temporary `window` compatibility layer when inline handlers are retired.
- Move remaining assumptions-table presentation fully into the UI layer if desired as part of engine/UI separation.
- Eliminate calculation-path DOM mutation in break-even and purchase-cost paths via data objects rather than field writes.

---

## Remaining DOM Dependencies

### Expected during Stage 1

| Dependency | Why it remains |
|------------|----------------|
| UI modules (`scenario-form`, `calculated-fields`, `results-view`, `comparison-view`, `quick-calculator`, `event-bindings`) | Presentation layer; DOM access is appropriate. |
| Storage modules (`app-storage`, `assumption-profiles`) | Persist and restore form field values from/to the DOM. |
| `js/inputs/user-inputs.js`, `js/inputs/market-data.js` | Stage 1 input boundary still reads live form fields. |
| `app.js` assumptions table build/apply | Orchestrates market-assumption UI still owned near startup. |
| Inline HTML `onclick` → `window.*` handlers | Compatibility layer documented in `app.js`; not removed in Stage 1. |

### To be removed during Stage 2

| Dependency | Why it remains today |
|------------|----------------------|
| Scenario modules reading slot fields via `getInput` / `hasInput` / `raw` | Transitional; scenarios still mirror Version 22 DOM-backed assembly. |
| `js/components/property/purchase-costs.js` reading/writing slot DOM | Purchase-cost calculation still bound to slot field IDs. |
| `js/results/break-even.js` temporarily mutating `rentPaid` in the DOM | Preserves Version 22 binary-search behaviour; must become data-driven later. |
| `calculateSlot` reading type/name/inputs and writing calculated fields/warnings | Dispatcher still bridges DOM UI and scenario modules. |

---

## Dependency Review

| Check | Result |
|-------|--------|
| Circular dependencies | None found. Scenarios, UI, and storage do not import `app.js`. Break-even receives `calculateSlot` as an injected callback. |
| Duplicated business calculations | No duplicate scenario assembly remains in `app.js`. Components own formulas; scenarios compose them. |
| Duplicated UI implementation | No duplicate form/results/comparison/quick-calc implementations remain in `app.js`. |
| Duplicated storage implementation | Save/load/reset, profiles, and CSV live only in `js/storage/`. |

**Unused or residual symbols in `app.js` (documented, not changed):** several component/result imports (`pmt`, `loanBalance`, `mortgageStats`, `financePlan`, `simulateInvestment`, `calcPurchaseCosts`, `calculateProperty`, rent helpers, `calculateNetWorth`, and related formatters) and helpers such as `optional` / `getSlotRaw` are no longer required for the dispatcher path after scenario extraction. They remain as transitional leftovers from the migration and are not Stage 1 blockers.

---

## Stage 2 Blockers

No architectural blockers were found.

Transitional DOM coupling in scenarios, inputs, purchase costs, and break-even is expected Stage 1 residue and is the intended subject of Stage 2, not a barrier to starting it.

---

## Final Verdict

**Stage 1 Complete with Transitional Items**

Stage 1 goals are met: Version 22 behaviour is preserved in a modular layout covering core, inputs, business components, scenarios, results, UI, and storage, with `app.js` reduced to orchestration plus documented transitional bridges. Remaining DOM-bound calculation and compatibility layers are explicit, intentional, and deferred to Stage 2.

---

# Stage 2 Starting Point

## Stable architecture

The following are now treated as stable Stage 1 outcomes:

- Business components are independent modules that own domain formulas.
- Scenarios compose existing components; they do not redefine those formulas.
- Results (net worth, break-even) are calculated in dedicated result modules.
- UI modules present forms, calculated fields, results, and comparisons.
- Storage owns persistence and export.
- `app.js` orchestrates wiring, dispatch, startup, and temporary compatibility.

Runtime case identifiers (`case1`–`case4`), storage keys, CSV layout, HTML IDs, and default numerical outputs remain the compatibility contract with Version 22.

## Stage 2 objective

The next goal is to separate the calculation engine from the DOM by introducing explicit data contracts between the UI layer and the Scenario Engine, while preserving identical numerical behaviour.
