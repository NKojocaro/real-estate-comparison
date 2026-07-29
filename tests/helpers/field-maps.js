// ARCHITECTURE NOTE:
// Explicit, structured mapping of which ScenarioResult fields are compared for each
// case type, and why fields that are NOT compared are excluded. A fixture field that
// is not covered by NUMERIC_FIELDS, DEEP_FIELDS, or EXCLUDED_FIELDS for its case type
// must cause an explicit test failure (see assertScenarioResult) rather than being
// silently skipped, per the approved Stage 3 checklist.
//
// Fields are excluded only when they are not returned by the pure scenario function
// itself (i.e. they are built by app.js's orchestration layer — calculateScenarioFromInput
// / createScenarioResult / buildPurchaseCalculatedFields — which this suite does not
// import or reimplement). Those behaviours are covered by documented manual checks
// instead (see docs/case2-manual-verification.md and docs/refactor-progress.md).

const COMMON_NUMERIC_FIELDS = [
  'netWorth', 'realNet', 'propertyFinal', 'mortgageBalance', 'selling',
  'investmentNet', 'investmentGross', 'investmentTax', 'investmentGain',
  'deficit', 'actualEquity', 'entryCosts', 'mortgagePayment', 'initialInvest',
  'monthlyDeposits', 'monthlyTargetInvestment', 'totalHousing', 'totalFreeCash',
  'totalHousingSurplus', 'totalNetMonthlyToInvest', 'monthsOver', 'maxMonthlyOver',
  'totalMonthlyOver'
];

const COMMON_DEEP_FIELDS = ['deficitReasons'];

const EXCLUDED_FIELDS = {
  warnings: 'Built by app.js\'s calculateScenarioFromInput (HTML warning strings), not returned by the pure scenario function. Covered by manual verification only (see docs/refactor-progress.md Stage 3 / docs/case2-manual-verification.md).',
  warningCount: 'Same as warnings — an app.js-only presentation field derived from the warnings array.',
  calculatedFields: 'Built by js/contracts/scenario-result.js (buildPurchaseCalculatedFields/buildRentInvestCalculatedFields) from plan/stats/purchase at the app.js orchestration layer; not part of the raw scenario function output.',
  details: 'Internal orchestration trace object (price/plan/stats/purchase/etc.); not a versioned public ScenarioResult field per refactor-analysis-stage1-3-4-he.md §1.7.',
  plan: 'Internal trace field superseded by calculatedFields at the orchestration layer; see refactor-analysis-stage1-3-4-he.md §1.7 ("שדות מעבר ותצוגה").',
  stats: 'Internal trace field; see `plan`.',
  manualPayment: 'Internal trace field; see `plan`.',
  sim: 'Internal trace field; see `plan`.'
};

// case3-specific exclusions.
//
// `cases.case3.results` in the golden baseline fixture contains `moveCountUsed`
// and `moveTotal`. Investigated (Stage 3, pre-commit): confirmed via
// `js/scenarios/investment-property.js` (current) and `real_estate_comparison_he_v22.html`
// (original pre-modularization single-file legacy app, retained unchanged) that
// NO version of this application — legacy or modular — has ever returned these
// at the top level of case3's result. Both versions set `moveCount`/`moveTotal`
// only on an internal `details` object (`details.moveCount`, `details.moveTotal`);
// `setCalc('moveCountUsed', ...)`/`setCalc('movingTotal', ...)` are called for
// case4 only, never case3, in either the legacy file or the current code.
// The fixture values (2, 50000) match `moveCost(25000) * defaultMoves(10)=2`
// exactly, confirming they were read from `details.moveCount`/`details.moveTotal`
// during fixture capture and mislabeled with a hybrid of case4's field name
// (`moveCountUsed`) and `details`'s internal name (`moveTotal`, not case4's real
// `movingTotal`) — a fixture-authoring artifact, not a real production field.
// This is a fixture-mapping clarification, not a calculation regression; the
// fixture's numeric values are unchanged and still correct for `details.*`.
const CASE3_EXCLUDED_FIELDS = Object.assign({}, EXCLUDED_FIELDS, {
  moveCountUsed: 'Legacy fixture artifact for case3: derived from the internal, never-publicly-returned details.moveCount during fixture capture. No current or historical (legacy single-file) production path returns moveCountUsed at the top level for case3 — only case4 does. See docs/refactor-progress.md Stage 3 investigation.',
  moveTotal: 'Legacy fixture artifact for case3: derived from the internal, never-publicly-returned details.moveTotal during fixture capture. No current or historical (legacy single-file) production path returns moveTotal at the top level for case3. See docs/refactor-progress.md Stage 3 investigation.'
});

export const FIELD_MAPS = {
  case1: {
    numeric: [...COMMON_NUMERIC_FIELDS],
    deep: [...COMMON_DEEP_FIELDS],
    excluded: EXCLUDED_FIELDS
  },
  case3: {
    numeric: [...COMMON_NUMERIC_FIELDS, 'netRentAvg', 'rentGap'],
    deep: [...COMMON_DEEP_FIELDS],
    excluded: CASE3_EXCLUDED_FIELDS
  },
  case4: {
    numeric: [...COMMON_NUMERIC_FIELDS, 'moveCountUsed', 'movingTotal', 'avgRent'],
    deep: [...COMMON_DEEP_FIELDS],
    excluded: EXCLUDED_FIELDS
  }
};

/**
 * Compares `actual` (the real, unmodified scenario function's return value) against
 * `expected` (a fixture's `results` object) for every key present in `expected`.
 * Throws with a clear message identifying the exact unmapped field if `expected`
 * contains a key not covered by numeric/deep/excluded for this case type — this is
 * the mechanism that prevents silently skipping a fixture field.
 */
export function assertScenarioResult(caseType, actual, expected, { assert, note = '' } = {}) {
  const map = FIELD_MAPS[caseType];
  if (!map) throw new Error(`assertScenarioResult: no field map defined for case type "${caseType}"`);

  for (const key of Object.keys(expected)) {
    if (map.numeric.includes(key)) {
      if (!Number.isFinite(actual[key]) || !Number.isFinite(expected[key])) {
        throw new Error(`${note} field "${key}": expected finite numbers, got actual=${actual[key]}, expected=${expected[key]}`);
      }
      continue; // numeric comparison performed by caller via assertWithinTolerance (kept in caller for clearer per-field failure messages)
    }
    if (map.deep.includes(key)) {
      continue; // deep-equality comparison performed by caller via assert.deepStrictEqual
    }
    if (Object.prototype.hasOwnProperty.call(map.excluded, key)) {
      continue; // intentionally excluded with a documented reason; not silently skipped
    }
    throw new Error(`${note} fixture field "${key}" is not mapped for case type "${caseType}" (not in numeric, deep, or excluded lists). Update tests/helpers/field-maps.js explicitly before proceeding.`);
  }
}
