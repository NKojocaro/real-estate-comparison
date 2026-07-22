// ARCHITECTURE NOTE:
// MarketData is the explicit contract for active market assumptions used during calculation.
// The engine must not know whether values came from a risk profile, manual edits, or a future agent/API.
// Assumption definitions (conservative/base/optimistic triples) remain owned by the inputs/assumption layer.
// This factory only builds the active calculation object and derived monthly rates.

export function createMarketData(assumptionValues = {}) {
  const m = Object.assign({}, assumptionValues);
  m.monthlyAlt = Math.pow(1 + (m.altReturn || 0) / 100, 1 / 12) - 1;
  m.monthlyRentGrowth = Math.pow(1 + (m.rentGrowth || 0) / 100, 1 / 12) - 1;
  return m;
}
