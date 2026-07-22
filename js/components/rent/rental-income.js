// ARCHITECTURE NOTE:
// Represents gross and net rental income from an investment property.
// Vacancy and tax/expense adjustments remain simplified percentage-based assumptions from version 22.
// Future tax-model changes must be deliberate and separately verified.
// Any future refactoring touching this module must explicitly review this note.

import { avgGrowing } from './rent-utils.js';

export function calculateRentalIncome({initialGrossRent,monthlyRentGrowth,vacancyMonthsPerYear,rentTaxPct,months}){
  const grossRentAt=(monthIndex)=>initialGrossRent*Math.pow(1+monthlyRentGrowth,monthIndex);
  const netRentAt=(monthIndex)=>grossRentAt(monthIndex)*Math.max(0,1-vacancyMonthsPerYear/12)*Math.max(0,1-rentTaxPct/100);
  const averageGrossRent=avgGrowing(initialGrossRent,monthlyRentGrowth,months);
  const averageNetRent=averageGrossRent*Math.max(0,1-vacancyMonthsPerYear/12)*Math.max(0,1-rentTaxPct/100);
  return{grossRentAt,netRentAt,averageGrossRent,averageNetRent};
}
