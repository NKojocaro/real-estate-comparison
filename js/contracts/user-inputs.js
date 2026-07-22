// ARCHITECTURE NOTE:
// UserInputs is the explicit contract for user-owned global parameters.
// It must contain only information the user controls for the comparison run.
// Builders at the UI/input boundary create this object; the engine must not read these values from the DOM.
// Future sources (forms, saved state, APIs) may produce the same shape without changing the engine.

export function createUserInputs({
  years = 0,
  equityAvailable = 0,
  monthlyHousingBudget = 0,
  freeMonthlyCash = 0,
  months
} = {}) {
  return {
    years,
    equityAvailable,
    monthlyHousingBudget,
    freeMonthlyCash,
    months: months != null ? months : Math.max(0, Math.round(years * 12))
  };
}
