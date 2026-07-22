// ARCHITECTURE NOTE:
// ScenarioInput is the explicit boundary object passed toward the Scenario Engine.
// It combines UserInputs, MarketData, scenario metadata, and ScenarioData (slot-specific inputs).
// case1, case3, and case4 calculate from ScenarioData / user / market (no DOM).
// case2 remains a deferred Legacy scenario and may still read slot fields from the DOM.
// Do not redesign calculations when extending this contract.

export function createScenarioInput({
  user,
  market,
  slot,
  type,
  name,
  monthlyTargetInvestment = 0,
  scenarioData = null
} = {}) {
  const globals = Object.assign({}, user, market);
  return {
    user,
    market,
    slot,
    type,
    name,
    monthlyTargetInvestment,
    scenarioData,
    // Transitional flat view matching the former `g` object used by scenarios and components.
    globals
  };
}
