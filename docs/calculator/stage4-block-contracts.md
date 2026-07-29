# Stage 4 — Block and Effect Contracts Design

This document formalizes the effect shapes and block contracts proposed in the refactor analysis, serving as the specification for Stage 5 (declarative case definitions) and Stage 6 (compiler/runner). It introduces no behavior changes and does not implement engine or registry code.

## 1. Effect Shapes

All monetary amounts in these shapes represent **non-negative magnitudes**. The direction (income vs. expense) or kind (asset vs. liability) determines the sign during aggregation. This prevents silent double-negation bugs.

### 1.1 `initialCapitalUse`
Used for capital locked before the investment balance is created (e.g., actual equity in a property).
```typescript
{
  id: string,
  sourceBlock: string,
  amount: number,
  category: string,
  description: string
}
```

### 1.2 `capitalEvent`
A one-time capital event (e.g., purchase costs, moving costs, construction index).
```typescript
{
  id: string,
  sourceBlock: string,
  month: number,
  direction: 'income' | 'expense',
  amount: number,
  category: string,
  description: string
}
```

### 1.3 `monthlyFlow`
A recurring monthly flow (e.g., mortgage payment, rent, maintenance).
```typescript
{
  id: string,
  sourceBlock: string,
  direction: 'income' | 'expense',
  category: string,
  startMonth: number,
  endMonthExclusive: number,
  amountAt: (month: number, context: object) => number,
  description: string
}
```

### 1.4 `terminalPosition`
A final position at the end of the simulation horizon (e.g., property value, mortgage balance, selling costs).
```typescript
{
  id: string,
  sourceBlock: string,
  kind: 'asset' | 'liability' | 'cost',
  amount: number,
  category: string,
  description: string
}
```

## 2. Validation, Diagnostics, and Warnings

These shapes are independent of the UI and are returned by a block's `validate()` or `prepare()`/`emit()` phases.

### 2.1 `ValidationIssue`
Returned by a block's `validate()` method.
```typescript
{
  code: string,
  sourceBlock: string,
  severity: 'error' | 'warning',
  field?: string,
  message: string
}
```
- `severity: 'error'` blocks execution of the affected scenario run.
- `severity: 'warning'` is reported but does not block execution.

### 2.2 `Diagnostic`
Non-fatal, informational data (e.g., `plan.status` text).
```typescript
{
  code: string,
  sourceBlock: string,
  severity: 'info',
  message: string,
  data?: object
}
```

### 2.3 `Warning`
Business-rule-triggered warnings surfaced to the user.
```typescript
{
  code: string,
  sourceBlock: string,
  severity: 'warning' | 'bad',
  message: string,
  data?: object
}
```

## 3. Ownership and Identity Rules

- **`id`**: Unique per effect instance. Format: `${sourceBlock}:${category}` (e.g., `purchaseCosts:entryCosts`), or `${sourceBlock}:${category}:${index}` for repeatable effects (e.g., `movingCosts:move:0`).
- **`sourceBlock`**: Always the emitting block's own ID. Set by the compiler/runner from the block definition, not by the block author, to prevent spoofing.
- **`category`**: A semantic classification value for aggregation and presentation (e.g., `entryCosts`, `fundingGap`, `constructionIndex`, `moveCost`, `mortgagePayment`, `maintenance`). It is **not** globally unique: distinct blocks may legitimately use the same category string where the business meaning warrants it.
- **Duplicate Detection**: Duplicate prevention uses stable unique effect IDs and documented producer ownership. Aggregation rejects duplicate effect identities and detects an effect identity emitted by an unexpected producer. The compiler guarantees one `emit()` call per active block per scenario run.

## 4. Empty-vs-Zero Semantics

During `legacy-v22` compatibility, block inputs may retain `OptionalNumber` / `OptionalRaw` wrappers wherever fallback semantics matter.
- **Single Ownership of Resolution**: The relevant block is the sole owner of resolving that value in its `prepare()` phase, using the existing production resolution logic verbatim.
- The compiler must **not** pre-resolve a value that its receiving block also resolves. This preserves the existing distinction between an omitted value and an explicit zero.

## 5. Timing and Horizon Behavior

- **Intended Timing Emitted by Blocks**: `capitalEvent.month` is the intended, non-negative absolute month. It may be beyond the simulation horizon. Similarly, `monthlyFlow.startMonth` and `endMonthExclusive` express the intended absolute interval and may extend outside the simulated horizon.
- **Horizon Behavior Applied by Consumers**: Under `legacy-v22`, the Funding Policy is the sole consumer responsible for applying the current final-month clamp when processing a capital event. Emitters must not pre-clamp. The monthly timeline consumer intersects the `monthlyFlow` interval with simulated months; it does not require producers to truncate their ranges first.

## 6. Case 2 Timing Rules

The contract design preserves three independent timing rules for case 2:
1. `mortgage` starts at its own `mortgageStartMonth`; it is independent of `deliveryMonth`.
2. `temporaryHousing` and `bridgeFinancing` apply through, and end at, `deliveryMonth`.
3. `property` maintenance begins at `deliveryMonth`.

`offPlanDelivery` exports `deliveryMonth` for the blocks that depend on delivery timing. It does not determine the mortgage start month.

## 7. Mapping Existing One-Time Events to Future Producers

Every existing one-time event maps to exactly one future block producer:

| Current `reason` string | Scenario module(s) | Future block (exclusive owner) | Future `category` |
|---|---|---|---|
| `'עלויות רכישה וכניסה'` (entry/purchase costs) | case1, case2, case3 | `purchaseCosts` | `entryCosts` |
| `'חסר הון עצמי מול דרישת הבנק'` (funding gap, conditional on `fundingGap>0`) | case1, case2, case3 | `purchaseFunding` | `fundingGap` |
| `'מדד תשומות בנייה'` (construction index, at delivery month) | case2 only | `offPlanDelivery` | `constructionIndex` |
| `'עלויות מעבר'` (moving cost, N events via `oneTimeEventsFromMoving`) | case3, case4 | `movingCosts` | `moveCost` |
| `'עלויות נוספות'` (extra costs, `extra>0`, case4 only) | case4 only | `movingCosts` | `moveExtraCosts` |

## 8. Constraints from `unified-v1` Rules

The shapes remain neutral to funding policy. None of the four effect shapes reference `legacy-v22` or `unified-v1`.
1. `plannedEquity` stays a manual block input.
2. `monthlyInvestment` removal on `unified-v1` is a case-definition/input-contract concern, not an effect-shape concern.
3. Unused capital invested automatically / positive monthly remainder invested automatically are Funding Policy behaviors consuming `initialCapitalUse`/`monthlyFlow` totals.
4. Future one-time capital events drawing from invested capital is modeled by `capitalEvent`.
5. No reserve/buffer account: no `terminalPosition`/`capitalEvent` category is reserved for a buffer in this stage's design.
6. Monthly shortfall as a warning, never auto-funded, under `unified-v1`: `monthlyFlow` shapes stay policy-neutral; the shortfall branching is inside the Funding Policy.
