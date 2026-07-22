// ARCHITECTURE NOTE:
// ScenarioResult is the complete calculation output for one scenario.
// It must contain all data required for presentation.
// The UI must not recalculate business values.
// calculatedFields provides the values displayed in read-only form fields
// (mapped to the DOM by the UI layer via applyScenarioPresentation).
// warnings remain calculation outputs (rendered HTML strings); visual rendering belongs to the UI.
// Existing Version 22 top-level keys remain for compatibility.
// Future result changes must be explicit and versioned.
//
// calculatedFields policy: include only fields that apply to the scenario.
// Inapplicable fields are omitted (not set to null).
// warnings is the approved complete warning output (HTML strings; transitional form).
// createScenarioResult marks the boundary and returns the assembled result object.

/**
 * Builds calculatedFields for property-purchase scenarios (case1–case3).
 * Values come from existing plan/stats/purchase/scenario results — no recalculation.
 */
export function buildPurchaseCalculatedFields({ plan, stats, purchase, actualEquity, initialInvest, extras = {} }) {
  const fields = {
    bankMax: plan.bankMax,
    minEquity: plan.minEquity,
    requiredMortgage: plan.desired,
    mortgage: plan.mortgage,
    fundingGap: plan.fundingGap,
    actualEquity,
    payment: stats.pay,
    balance: stats.balance,
    totalPaid: stats.totalPaid,
    principalRepaid: stats.principalRepaid,
    interestPaid: stats.interestPaid,
    repaymentRatio: stats.repaymentRatio,
    investStart: initialInvest
  };
  if (purchase) {
    fields.purchaseTax = purchase.tax;
    fields.brokerCost = purchase.brokerCost;
    fields.lawyerCost = purchase.lawyerCost;
    fields.requiredPurchase = purchase.required;
    fields.optionalPurchase = purchase.optional;
    fields.entryCosts = purchase.total;
  }
  if (extras.netRentAvg !== undefined) fields.netRentAvg = extras.netRentAvg;
  if (extras.rentGap !== undefined) fields.rentGap = extras.rentGap;
  return fields;
}

/**
 * Builds calculatedFields for case4 (rent-and-invest).
 */
export function buildRentInvestCalculatedFields({ moveCountUsed, movingTotal, avgRent, initialInvest }) {
  return {
    moveCountUsed,
    movingTotal,
    avgRent,
    investmentStart: initialInvest
  };
}

export function createScenarioResult(result) {
  return result;
}
