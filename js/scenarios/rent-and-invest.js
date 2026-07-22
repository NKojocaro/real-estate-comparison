// ARCHITECTURE NOTE:
// This module represents one complete financial strategy.
// It composes existing business components and must not duplicate their formulas.
// The current implementation mirrors version 22 exactly.
// Existing case identifiers remain unchanged for UI and saved-data compatibility.
// Future scenario changes must be deliberate and separately verified.
// New scenarios should reuse existing components whenever possible.
//
// Stage 2: This scenario now receives all slot-specific business inputs through ScenarioData.
// It must not read from the DOM.
// The ScenarioData reader remains the current UI boundary.
// Future UI, API, database, or agent sources may create the same ScenarioData contract.
// Business calculations must remain independent of the data source.
// Any refactoring touching the module must explicitly review this note.

import { oneTimeEventsFromMoving, defaultMoves } from '../components/rent/rent-utils.js';
import { calculateRentPaid } from '../components/rent/rent-paid.js';
import { simulateInvestment } from '../components/cashflow/investment-simulation.js';
import { calculateNetWorth } from '../results/net-worth.js';

export function calculateRentAndInvestScenario(scenarioInput){
  const g=scenarioInput.globals;
  const data=scenarioInput.scenarioData;
  const monthlyTargetInvestment=data.investment.monthlyInvestment;
  const initialInvest=g.equityAvailable;
  const rent0=data.residentialRent.rentPaid;
  const mvCost=data.moving.moveCost;
  const mvCount=data.moving.moveCount.provided?data.moving.moveCount.value:defaultMoves(g.years);
  const extraCosts=data.moving.extraCosts;
  const events=oneTimeEventsFromMoving(mvCost,mvCount,g.months,extraCosts);
  const rentPaid=calculateRentPaid({initialRent:rent0,monthlyRentGrowth:g.monthlyRentGrowth,months:g.months});
  const monthlyHousingFn=(m)=>rentPaid.monthlyRentAt(m);
  const propertyFinal=0,mortgageBalance=0,selling=0,mortgagePayment=0,actualEquity=0,entryCosts=0;
  const details={moveCount:mvCount,moveTotal:mvCost*mvCount};
  const sim=simulateInvestment({initial:initialInvest,months:g.months,monthlyRate:g.monthlyAlt,capitalTaxPct:g.capitalGainsTax,monthlyHousingBudget:g.monthlyHousingBudget,freeMonthlyCash:g.freeMonthlyCash,monthlyHousingFn,monthlyTargetInvestment:monthlyTargetInvestment,events});
  const {netWorth,realNet}=calculateNetWorth({propertyFinal,mortgageBalance,selling,investmentNet:sim.net,deficit:sim.deficit,inflation:g.inflation,years:g.years});
  return{netWorth,realNet,propertyFinal,mortgageBalance,selling,investmentNet:sim.net,investmentGross:sim.gross,investmentTax:sim.tax,investmentGain:sim.gain,initialInvest:Math.max(0,initialInvest),monthlyDeposits:sim.monthlyDeposits,monthlyTargetInvestment,deficit:sim.deficit,deficitReasons:sim.deficitReasons,monthsOver:sim.monthsOver,maxMonthlyOver:sim.maxMonthlyOver,totalMonthlyOver:sim.totalMonthlyOver,totalHousing:sim.totalHousing,totalFreeCash:sim.totalFreeCash,totalHousingSurplus:sim.totalHousingSurplus,totalNetMonthlyToInvest:sim.totalNetMonthlyToInvest,mortgagePayment,actualEquity,entryCosts,details,sim,moveCountUsed:mvCount,movingTotal:mvCost*mvCount+extraCosts,avgRent:rentPaid.averageMonthlyRent};
}
