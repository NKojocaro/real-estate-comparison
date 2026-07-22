// ARCHITECTURE NOTE:
// ScenarioData contains slot-specific user inputs for one scenario.
// It does not contain global user inputs or market assumptions (those live on ScenarioInput.user / .market).
// It must not contain DOM elements, functions, or calculated outputs (*_calc fields).
// Existing case IDs (case1–case4) remain the discriminator for Version 22 compatibility.
// Future scenarios should define their own explicit data shape rather than overloading these groups.
// Factories only assemble plain data objects — they do not calculate business results.

/**
 * Optional override: empty and zero are different.
 * `provided === false` means the field was left empty; engines may apply market/default fallbacks later.
 */
export function optionalNumber(value, provided) {
  return { value: provided ? value : 0, provided: !!provided };
}

export function optionalRaw(rawValue) {
  const raw = rawValue == null ? '' : String(rawValue);
  return { raw, provided: raw !== '' };
}

export function createCase1ScenarioData({ property, financing, purchaseCosts, investment }) {
  return { property, financing, purchaseCosts, investment };
}

export function createCase2ScenarioData({ property, financing, purchaseCosts, delivery, temporaryHousing, investment }) {
  return { property, financing, purchaseCosts, delivery, temporaryHousing, investment };
}

export function createCase3ScenarioData({ property, financing, purchaseCosts, rentalIncome, residentialRent, moving, investment }) {
  return { property, financing, purchaseCosts, rentalIncome, residentialRent, moving, investment };
}

export function createCase4ScenarioData({ residentialRent, moving, investment }) {
  return { residentialRent, moving, investment };
}

export function createScenarioData(type, groups) {
  if (type === 'case1') return createCase1ScenarioData(groups);
  if (type === 'case2') return createCase2ScenarioData(groups);
  if (type === 'case3') return createCase3ScenarioData(groups);
  if (type === 'case4') return createCase4ScenarioData(groups);
  return null;
}
