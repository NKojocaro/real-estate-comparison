# case2 — Off-plan Purchase (Deferred Legacy)

## What it is

`case2` (`דירה על הנייר ואז מגורים`) is the Version 22 off-plan / pre-delivery purchase strategy. Runtime id remains `case2`. Implementation: `js/scenarios/off-plan-purchase.js`.

## Why it is deferred

The current model is incomplete for the product’s long-term off-plan needs. Incremental DOM→ScenarioData migration and business-model tweaks are **not** planned for this Version 22 copy.

## Current status

- Remains **active** in the UI for compatibility and regression reference.
- Case id, label, storage, and numerical behaviour stay unchanged.
- No further DOM migration for case2 in the current architecture-completion work.
- Trusted baseline: `tests/fixtures/v22-regression-baseline.json` (`cases.case2`).

## Future replacement

Redesign from business requirements and rebuild on the ScenarioData-based engine. Do **not** copy Version 22 blindly. Keep existing case2 baseline values available for comparison until replacement is approved.
