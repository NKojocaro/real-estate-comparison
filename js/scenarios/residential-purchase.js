// ARCHITECTURE NOTE:
// This module represents one complete financial strategy.
// It composes existing business components and must not duplicate their formulas.
// The current implementation mirrors version 22 exactly.
// Existing case identifiers remain unchanged for UI and saved-data compatibility.
// Future scenario changes must be deliberate and separately verified.
// New scenarios should reuse existing components whenever possible.
//
// Stage 2: All slot-specific case1 business inputs now arrive through ScenarioData.
// The scenario is independent of the DOM.
// The current UI creates ScenarioData through the scenario-data reader.
// Future UI/API/database/agent sources may create the same contract.
// The scenario must not inspect the data source.
// Formulas remain those of Version 22 until an intentional business-model change is approved.
// Any refactoring touching the module must explicitly review this note.

import { financePlan } from '../components/financing/finance-plan.js';
import { mortgageStats } from '../components/mortgage.js';
import { calcPurchaseCosts } from '../components/property/purchase-costs.js';
import { calculateProperty } from '../components/property/property.js';
import { simulateInvestment } from '../components/cashflow/investment-simulation.js';
import { calculateNetWorth } from '../results/net-worth.js';

export function calculateResidentialPurchaseScenario(scenarioInput){
  const user=scenarioInput.user;
  const market=scenarioInput.market;
  const data=scenarioInput.scenarioData;
  const property=data.property;
  const financing=data.financing;
  const monthlyTargetInvestment=data.investment.monthlyInvestment;
  const price=property.price;
  const plannedEquity=property.plannedEquity;
  const ltv=financing.ltvLimit||75;
  const manualMortgage=financing.manualMortgage.raw;
  const plan=financePlan(price,plannedEquity,ltv,manualMortgage,user);
  const actualEquity=plan.actualEquityUsed;
  const initialInvest=user.equityAvailable-actualEquity;
  const purchase=calcPurchaseCosts({type:'case1',price,market,purchaseCosts:data.purchaseCosts});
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
  const events=[];
  events.push({month:0,amount:entryCosts,reason:'עלויות רכישה וכניסה'});
  if(plan.fundingGap>0)events.push({month:0,amount:plan.fundingGap,reason:'חסר הון עצמי מול דרישת הבנק'});
  const monthlyHousingFn=(m)=>{const mortgageDue=m<stats.term?stats.pay:0;return mortgageDue+maintMonthly};
  const details={price,plan,stats,annualMaint,purchase};
  const sim=simulateInvestment({initial:initialInvest,months:user.months,monthlyRate:market.monthlyAlt,capitalTaxPct:market.capitalGainsTax,monthlyHousingBudget:user.monthlyHousingBudget,freeMonthlyCash:user.freeMonthlyCash,monthlyHousingFn,monthlyTargetInvestment:monthlyTargetInvestment,events});
  const {netWorth,realNet}=calculateNetWorth({propertyFinal,mortgageBalance,selling,investmentNet:sim.net,deficit:sim.deficit,inflation:market.inflation,years:user.years});
  return{netWorth,realNet,propertyFinal,mortgageBalance,selling,investmentNet:sim.net,investmentGross:sim.gross,investmentTax:sim.tax,investmentGain:sim.gain,initialInvest:Math.max(0,initialInvest),monthlyDeposits:sim.monthlyDeposits,monthlyTargetInvestment,deficit:sim.deficit,deficitReasons:sim.deficitReasons,monthsOver:sim.monthsOver,maxMonthlyOver:sim.maxMonthlyOver,totalMonthlyOver:sim.totalMonthlyOver,totalHousing:sim.totalHousing,totalFreeCash:sim.totalFreeCash,totalHousingSurplus:sim.totalHousingSurplus,totalNetMonthlyToInvest:sim.totalNetMonthlyToInvest,mortgagePayment,actualEquity,entryCosts,details,plan,stats,manualPayment,sim};
}
