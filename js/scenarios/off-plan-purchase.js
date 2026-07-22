// ARCHITECTURE NOTE:
// This module represents one complete financial strategy.
// It composes existing business components and must not duplicate their formulas.
// The current implementation mirrors version 22 exactly.
// Existing case identifiers remain unchanged for UI and saved-data compatibility.
// Future scenario changes must be deliberate and separately verified.
// New scenarios should reuse existing components whenever possible.
//
// LEGACY / DEFERRED (case2 — Off-plan Purchase):
// case2 is retained as a Version 22 compatibility scenario.
// Its current calculation model is incomplete and intentionally deferred.
// It must not receive incremental business-model improvements.
// It will later be redesigned and rebuilt using the final ScenarioData-based engine.
// Current formulas and behaviour must remain unchanged until that replacement is approved.
// Any future change touching this file must explicitly review this note.
// Any refactoring touching the module must explicitly review this note.

import { getInput, raw, hasInput } from '../core/dom.js';
import { financePlan } from '../components/financing/finance-plan.js';
import { mortgageStats } from '../components/mortgage.js';
import { calcPurchaseCosts } from '../components/property/purchase-costs.js';
import { calculateProperty } from '../components/property/property.js';
import { simulateInvestment } from '../components/cashflow/investment-simulation.js';
import { calculateNetWorth } from '../results/net-worth.js';

function getSlotVal(slot,field){return getInput(`alt${slot}_${field}`)}
function getSlotRaw(slot,field){return raw(`alt${slot}_${field}`)}

export function calculateOffPlanPurchaseScenario(scenarioInput){
  // Stage 2: accept ScenarioInput. Slot field reads remain DOM-backed until a later migration step.
  const slot=scenarioInput.slot;
  const g=scenarioInput.globals;
  const monthlyTargetInvestment=scenarioInput.monthlyTargetInvestment;
  const price=getSlotVal(slot,'price');
  const plannedEquity=getSlotVal(slot,'equity');
  const ltv=getSlotVal(slot,'ltvLimit')||75;
  const manualMortgage=getSlotRaw(slot,'manualMortgage');
  const plan=financePlan(price,plannedEquity,ltv,manualMortgage,g);
  const actualEquity=plan.actualEquityUsed;
  const initialInvest=g.equityAvailable-actualEquity;
  const purchase=calcPurchaseCosts({type:'case2',price,market:scenarioInput.market,purchaseCosts:scenarioInput.scenarioData.purchaseCosts});
  const entryCosts=purchase.total;
  const startMonth=Math.max(0,Math.round(getSlotVal(slot,'mortgageStartMonth')));
  const manualPayment=hasInput(`alt${slot}_manualPayment`)?getSlotVal(slot,'manualPayment'):0;
  const stats=mortgageStats(plan.mortgage,g.mortgageRate,getSlotVal(slot,'mortgageYears'),g.months,startMonth,manualPayment);
  const mortgageBalance=stats.balance;
  const mortgagePayment=stats.pay;
  const prop=calculateProperty({price,years:g.years,appreciation:g.appreciation,maintenancePct:g.maintenancePct,manualMaintenance:getSlotVal(slot,'manualMaintenance'),hasManualMaintenance:hasInput(`alt${slot}_manualMaintenance`),sellingCostPct:g.sellingCostPct,manualSelling:getSlotVal(slot,'manualSelling'),hasManualSelling:hasInput(`alt${slot}_manualSelling`),endTaxes:getSlotVal(slot,'endTaxes')});
  const annualMaint=prop.annualMaint;
  const maintMonthly=prop.maintMonthly;
  const propertyFinal=prop.propertyFinal;
  const selling=prop.selling;
  const events=[];
  events.push({month:0,amount:entryCosts,reason:'עלויות רכישה וכניסה'});
  if(plan.fundingGap>0)events.push({month:0,amount:plan.fundingGap,reason:'חסר הון עצמי מול דרישת הבנק'});
  const wait=Math.min(g.months,Math.max(0,Math.round(getSlotVal(slot,'waitMonths'))));
  const rent0=getSlotVal(slot,'rentUntilDelivery');
  const bridge=getSlotVal(slot,'bridgeMonthlyCost');
  const constructionAdd=price*(g.constructionIndex/100)*(wait/12);
  events.push({month:wait,amount:constructionAdd,reason:'מדד תשומות בנייה'});
  const monthlyHousingFn=(m)=>{const rent=m<wait?rent0*Math.pow(1+g.monthlyRentGrowth,m):0;const mortgageDue=(m>=startMonth&&m<startMonth+stats.term)?stats.pay:0;const bridgeDue=m<wait?bridge:0;const maint=m>=wait?maintMonthly:0;return rent+mortgageDue+bridgeDue+maint};
  const details={price,plan,stats,annualMaint,purchase,wait,constructionAdd};
  const sim=simulateInvestment({initial:initialInvest,months:g.months,monthlyRate:g.monthlyAlt,capitalTaxPct:g.capitalGainsTax,monthlyHousingBudget:g.monthlyHousingBudget,freeMonthlyCash:g.freeMonthlyCash,monthlyHousingFn,monthlyTargetInvestment:monthlyTargetInvestment,events});
  const {netWorth,realNet}=calculateNetWorth({propertyFinal,mortgageBalance,selling,investmentNet:sim.net,deficit:sim.deficit,inflation:g.inflation,years:g.years});
  return{netWorth,realNet,propertyFinal,mortgageBalance,selling,investmentNet:sim.net,investmentGross:sim.gross,investmentTax:sim.tax,investmentGain:sim.gain,initialInvest:Math.max(0,initialInvest),monthlyDeposits:sim.monthlyDeposits,monthlyTargetInvestment,deficit:sim.deficit,deficitReasons:sim.deficitReasons,monthsOver:sim.monthsOver,maxMonthlyOver:sim.maxMonthlyOver,totalMonthlyOver:sim.totalMonthlyOver,totalHousing:sim.totalHousing,totalFreeCash:sim.totalFreeCash,totalHousingSurplus:sim.totalHousingSurplus,totalNetMonthlyToInvest:sim.totalNetMonthlyToInvest,mortgagePayment,actualEquity,entryCosts,details,plan,stats,manualPayment,sim};
}
