// ARCHITECTURE NOTE:
// Represents rent paid for residence.
// It calculates rent growth only.
// It does not decide how rent affects the full scenario cashflow.
// Any future refactoring touching this module must explicitly review this note.

import { avgGrowing } from './rent-utils.js';

export function calculateRentPaid({initialRent,monthlyRentGrowth,months}){
  const monthlyRentAt=(monthIndex)=>initialRent*Math.pow(1+monthlyRentGrowth,monthIndex);
  const averageMonthlyRent=avgGrowing(initialRent,monthlyRentGrowth,months);
  return{monthlyRentAt,averageMonthlyRent};
}
