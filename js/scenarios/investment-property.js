// ARCHITECTURE NOTE:
// This module represents one complete financial strategy.
// It composes existing business components and must not duplicate their formulas.
// The current implementation mirrors version 22 exactly.
// Existing case identifiers remain unchanged for UI and saved-data compatibility.
// Future scenario changes must be deliberate and separately verified.
// New scenarios should reuse existing components whenever possible.
//
// Stage 2: ScenarioData is the only source of slot-specific business inputs.
// The scenario must never access HTML directly.
// The current UI builds ScenarioData through the scenario-data reader.
// Future UI/API/agent/database sources may build the same contract.
// The scenario must not inspect the data source.
// Formulas remain those of Version 22 until an intentional business-model change is approved.
// Any refactoring touching the module must explicitly review this note.

import { financePlan } from '../components/financing/finance-plan.js';
import { mortgageStats } from '../components/mortgage.js';
import { calcPurchaseCosts } from '../components/property/purchase-costs.js';
import { calculateProperty } from '../components/property/property.js';
import { oneTimeEventsFromMoving, defaultMoves } from '../components/rent/rent-utils.js';
import { calculateRentPaid } from '../components/rent/rent-paid.js';
import { calculateRentalIncome } from '../components/rent/rental-income.js';
import { simulateInvestment } from '../components/cashflow/investment-simulation.js';
import { calculateNetWorth } from '../results/net-worth.js';

export function calculateInvestmentPropertyScenario(scenarioInput){
  const user=scenarioInput.user;
  const market=scenarioInput.market;
  const data=scenarioInput.scenarioData;
  const property=data.property;
  const financing=data.financing;
  const rental=data.rentalIncome;
  const moving=data.moving;
  const monthlyTargetInvestment=data.investment.monthlyInvestment;
  const price=property.price;
  const plannedEquity=property.plannedEquity;
  const ltv=financing.ltvLimit||75;
  const manualMortgage=financing.manualMortgage.raw;
  const plan=financePlan(price,plannedEquity,ltv,manualMortgage,user);
  const actualEquity=plan.actualEquityUsed;
  const initialInvest=user.equityAvailable-actualEquity;
  const purchase=calcPurchaseCosts({type:'case3',price,market,purchaseCosts:data.purchaseCosts});
  const entryCosts=purchase.total;
  const startMonth=0;
  const manualPayment=financing.manualPayment.provided?financing.manualPayment.value:0;
  const stats=mortgageStats(plan.mortgage,market.mortgageRate,financing.mortgageYears,user.months,startMonth,manualPayment);
  const mortgageBalance=stats.balance;
  const mortgagePayment=stats.pay;
  const prop=calculateProperty({
    price,
    years:user.years,
    appreciation:market.appreciation,
    maintenancePct:market.maintenancePct,
    manualMaintenance:property.manualMaintenance.value,
    hasManualMaintenance:property.manualMaintenance.provided,
    sellingCostPct:market.sellingCostPct,
    manualSelling:property.manualSelling.value,
    hasManualSelling:property.manualSelling.provided,
    endTaxes:property.endTaxes
  });
  const annualMaint=prop.annualMaint;
  const maintMonthly=prop.maintMonthly;
  const propertyFinal=prop.propertyFinal;
  const selling=prop.selling;
  let events=[];
  events.push({month:0,amount:entryCosts,reason:'עלויות רכישה וכניסה'});
  if(plan.fundingGap>0)events.push({month:0,amount:plan.fundingGap,reason:'חסר הון עצמי מול דרישת הבנק'});
  const rentReceived=rental.rentReceived;
  const vacancy=rental.manualVacancy.provided?rental.manualVacancy.value:market.vacancyMonths;
  const rentTax=rental.manualRentTax.provided?rental.manualRentTax.value:market.rentTaxPct;
  const rentPaid0=data.residentialRent.rentPaid;
  const mvCount=moving.moveCount.provided?moving.moveCount.value:defaultMoves(user.years);
  const mvCost=moving.moveCost;
  events=events.concat(oneTimeEventsFromMoving(mvCost,mvCount,user.months,0));
  const rentalIncome=calculateRentalIncome({initialGrossRent:rentReceived,monthlyRentGrowth:market.monthlyRentGrowth,vacancyMonthsPerYear:vacancy,rentTaxPct:rentTax,months:user.months});
  const residenceRent=calculateRentPaid({initialRent:rentPaid0,monthlyRentGrowth:market.monthlyRentGrowth,months:user.months});
  const monthlyHousingFn=(m)=>{const netIn=rentalIncome.netRentAt(m);const rentOut=residenceRent.monthlyRentAt(m);const mortgageDue=m<stats.term?stats.pay:0;return mortgageDue+rentOut+maintMonthly-netIn};
  const avgNet=rentalIncome.averageNetRent;
  const details={price,plan,stats,annualMaint,purchase,moveCount:mvCount,moveTotal:mvCost*mvCount};
  const sim=simulateInvestment({initial:initialInvest,months:user.months,monthlyRate:market.monthlyAlt,capitalTaxPct:market.capitalGainsTax,monthlyHousingBudget:user.monthlyHousingBudget,freeMonthlyCash:user.freeMonthlyCash,monthlyHousingFn,monthlyTargetInvestment:monthlyTargetInvestment,events});
  const {netWorth,realNet}=calculateNetWorth({propertyFinal,mortgageBalance,selling,investmentNet:sim.net,deficit:sim.deficit,inflation:market.inflation,years:user.years});
  return{netWorth,realNet,propertyFinal,mortgageBalance,selling,investmentNet:sim.net,investmentGross:sim.gross,investmentTax:sim.tax,investmentGain:sim.gain,initialInvest:Math.max(0,initialInvest),monthlyDeposits:sim.monthlyDeposits,monthlyTargetInvestment,deficit:sim.deficit,deficitReasons:sim.deficitReasons,monthsOver:sim.monthsOver,maxMonthlyOver:sim.maxMonthlyOver,totalMonthlyOver:sim.totalMonthlyOver,totalHousing:sim.totalHousing,totalFreeCash:sim.totalFreeCash,totalHousingSurplus:sim.totalHousingSurplus,totalNetMonthlyToInvest:sim.totalNetMonthlyToInvest,mortgagePayment,actualEquity,entryCosts,details,plan,stats,manualPayment,sim,netRentAvg:avgNet,rentGap:avgNet-stats.pay};
}
