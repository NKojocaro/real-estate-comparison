import { getInput } from '../core/dom.js';
import { createUserInputs } from '../contracts/user-inputs.js';

// UI/input-boundary builder: reads live form fields into the UserInputs contract.
// The Scenario Engine must receive UserInputs objects, not call this helper itself long-term.
export function readUserInputs() {
  return createUserInputs({
    years: getInput('years'),
    equityAvailable: getInput('equityAvailable'),
    monthlyHousingBudget: getInput('monthlyHousingBudget'),
    freeMonthlyCash: getInput('freeMonthlyCash')
  });
}

export { createUserInputs };
