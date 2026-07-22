// ARCHITECTURE NOTE:
// Break-even operates only on ScenarioInput copies.
// It must never modify UI or DOM state.
// It uses the same scenario engine as normal calculation (calculateScenarioFromInput).
// It currently adjusts only residential rent (scenarioData.residentialRent.rentPaid).
// Future break-even variables require explicit business approval.
// The current search algorithm remains Version 22-compatible
// (35 binary-search iterations; same bounds and comparison direction).
// Passing calculateScenario as a function dependency avoids a circular module import.
// Any future change to this module must explicitly review this note.

/**
 * Deep-clone ScenarioInput and set residential rent on the copy only.
 * Original input is never mutated.
 */
function cloneScenarioInputWithRent(scenarioInput, rentPaid) {
  const copy = structuredClone(scenarioInput);
  copy.scenarioData.residentialRent.rentPaid = rentPaid;
  return copy;
}

/**
 * Version 22 break-even rent search for case3 / case4.
 * @param {object} args
 * @param {object} args.scenarioInput - ScenarioInput used for the live scenario (not mutated)
 * @param {number} args.targetNetWorth - baseline net worth to match
 * @param {function} args.calculateScenario - calculateScenarioFromInput
 * @returns {number} break-even starting monthly rent (lo after 35 iterations)
 */
export function findBreakEvenRent({ scenarioInput, targetNetWorth, calculateScenario }) {
  const currentRent = scenarioInput.scenarioData.residentialRent.rentPaid;
  let lo = 0;
  let hi = Math.max(30000, currentRent * 3, 1);
  for (let i = 0; i < 35; i++) {
    const mid = (lo + hi) / 2;
    const trialInput = cloneScenarioInputWithRent(scenarioInput, mid);
    const r = calculateScenario(trialInput);
    if (r.netWorth >= targetNetWorth) lo = mid;
    else hi = mid;
  }
  return lo;
}
