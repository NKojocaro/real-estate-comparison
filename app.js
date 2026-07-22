
import { fmtMoney } from './js/core/numbers.js';
import { el, getInput, raw } from './js/core/dom.js';
import { readUserInputs } from './js/inputs/user-inputs.js';
import { assumptionDefs, readMarketData } from './js/inputs/market-data.js';
import { applyRiskProfile } from './js/assumptions/assumption-manager.js';
import { createScenarioInput } from './js/contracts/scenario-input.js';
import { createScenarioResult, buildPurchaseCalculatedFields, buildRentInvestCalculatedFields } from './js/contracts/scenario-result.js';
import { readScenarioData } from './js/inputs/scenario-data-reader.js';
import { findBreakEvenRent } from './js/results/break-even.js';
import { calculateResidentialPurchaseScenario } from './js/scenarios/residential-purchase.js';
import { calculateOffPlanPurchaseScenario } from './js/scenarios/off-plan-purchase.js';
import { calculateInvestmentPropertyScenario } from './js/scenarios/investment-property.js';
import { calculateRentAndInvestScenario } from './js/scenarios/rent-and-invest.js';
import { configureScenarioForm, renderSlots, renderFields, renderInitialSlots } from './js/ui/scenario-form.js';
import { applyScenarioPresentation } from './js/ui/calculated-fields.js';
import { configureResultsView, renderOutputs } from './js/ui/results-view.js';
import { renderComparison } from './js/ui/comparison-view.js';
import { toggleQuickCalc, calcAppend, calcClear, calcBack, calcEval } from './js/ui/quick-calculator.js';
import { configureEventBindings, handleInputChange, addInputListeners, registerDomReady } from './js/ui/event-bindings.js';
import { configureAppStorage, saveData, loadData, resetData } from './js/storage/app-storage.js';
import { configureAssumptionProfiles, refreshScenarioSelect, saveAssumptionProfile, deleteAssumptionProfile } from './js/storage/assumption-profiles.js';
import { configureCsvExport, exportCsv } from './js/storage/csv-export.js';
const slotCount=3;
const typeNames={none:'לא להשוות',case1:'קניית דירה יד 2 למגורים',case2:'דירה על הנייר ואז מגורים',case3:'קניית נכס + מגורים בשכירות',case4:'שוק ההון בלבד + שכירות'};
let results=[];
function buildAssumptions(){const tb=el('assumptionsTable').querySelector('tbody');tb.innerHTML='';for(const def of assumptionDefs){const [key,label,c,b,o,help]=def;tb.insertAdjacentHTML('beforeend',`<tr><td class="label">${label}</td><td><input id="${key}_used" inputmode="decimal" type="text" value="${b}"></td><td>${c}</td><td>${b}</td><td>${o}</td><td class="subtle">${help}</td></tr>`)}refreshScenarioSelect('base')}
function applyScenarioToUsed(){const sc=el('scenarioSelect').value;if(sc==='manual'){calculateAll();return}applyRiskProfile(sc);calculateAll()}
// globals carries nested UserInputs/MarketData plus a flat merge for transitional callers (e.g. scenario.globals / case2).
function globals(){const user=readUserInputs();const market=readMarketData();return Object.assign({},user,market,{user,market})}
function changeSlotType(slot){renderFields(slot,raw(`slot${slot}_type`));calculateAll()}
function getSlotVal(slot,field){return getInput(`alt${slot}_${field}`)}
// In-memory ScenarioInput per slot for the last calculateAll (not persisted; not user-facing).
let scenarioInputsBySlot={};

// ARCHITECTURE NOTE:
// calculateScenarioFromInput is the pure scenario calculation entry point.
// It accepts ScenarioInput and returns ScenarioResult.
// It must not access or update the DOM.
// UI/input readers are responsible for constructing ScenarioInput.
// UI modules are responsible for displaying ScenarioResult.
// case2 remains transitional/legacy until rebuilt (its scenario module may still read DOM).
// Do not remove this note accidentally.
function calculateScenarioFromInput(scenarioInput){
  if(!scenarioInput||!scenarioInput.type||scenarioInput.type==='none')return null;
  const {slot,type,name,monthlyTargetInvestment}=scenarioInput;
  let warnings=[];
  if(type==='case1'){
    const r=calculateResidentialPurchaseScenario(scenarioInput);
    const plan=r.plan,stats=r.stats,manualPayment=r.manualPayment,sim=r.sim;
    if(plan.desired>plan.bankMax)warnings.push(`<span class="bad">מימון:</span> המשכנתה שנדרשה גבוהה ממגבלת הבנק. המודל משתמש במקסימום בנקאי ומציג פער אם חסר הון.`);
    if(manualPayment>0&&manualPayment<stats.calc*0.85)warnings.push(`<span class="warn">משכנתה:</span> ההחזר הידני נמוך משמעותית מהחזר שפיצר המחושב.`);
    if(sim.monthsOver>0)warnings.push(`<span class="warn">תקציב דיור:</span> קיימת חריגה ב-${sim.monthsOver} חודשים. חריגה חודשית מקסימלית: ${fmtMoney(sim.maxMonthlyOver)}.`);
    if(sim.deficit>0)warnings.push(`<span class="bad">גירעון:</span> נוצר גירעון לא ממומן של ${fmtMoney(sim.deficit)}. מקור: ${Object.entries(sim.deficitReasons).map(([k,v])=>`${k} ${fmtMoney(v)}`).join(' | ')}`);
    const calculatedFields=buildPurchaseCalculatedFields({plan,stats,purchase:r.details&&r.details.purchase,actualEquity:r.actualEquity,initialInvest:r.initialInvest});
    return createScenarioResult({slot,type,name,netWorth:r.netWorth,realNet:r.realNet,propertyFinal:r.propertyFinal,mortgageBalance:r.mortgageBalance,selling:r.selling,investmentNet:r.investmentNet,investmentGross:r.investmentGross,investmentTax:r.investmentTax,investmentGain:r.investmentGain,initialInvest:r.initialInvest,monthlyDeposits:r.monthlyDeposits,monthlyTargetInvestment:r.monthlyTargetInvestment,deficit:r.deficit,deficitReasons:r.deficitReasons,monthsOver:r.monthsOver,maxMonthlyOver:r.maxMonthlyOver,totalMonthlyOver:r.totalMonthlyOver,totalHousing:r.totalHousing,totalFreeCash:r.totalFreeCash,totalHousingSurplus:r.totalHousingSurplus,totalNetMonthlyToInvest:r.totalNetMonthlyToInvest,mortgagePayment:r.mortgagePayment,actualEquity:r.actualEquity,entryCosts:r.entryCosts,details:r.details,warnings,calculatedFields});
  }
  if(type==='case2'){
    const r=calculateOffPlanPurchaseScenario(scenarioInput);
    const plan=r.plan,stats=r.stats,manualPayment=r.manualPayment,sim=r.sim;
    if(plan.desired>plan.bankMax)warnings.push(`<span class="bad">מימון:</span> המשכנתה שנדרשה גבוהה ממגבלת הבנק. המודל משתמש במקסימום בנקאי ומציג פער אם חסר הון.`);
    if(manualPayment>0&&manualPayment<stats.calc*0.85)warnings.push(`<span class="warn">משכנתה:</span> ההחזר הידני נמוך משמעותית מהחזר שפיצר המחושב.`);
    if(sim.monthsOver>0)warnings.push(`<span class="warn">תקציב דיור:</span> קיימת חריגה ב-${sim.monthsOver} חודשים. חריגה חודשית מקסימלית: ${fmtMoney(sim.maxMonthlyOver)}.`);
    if(sim.deficit>0)warnings.push(`<span class="bad">גירעון:</span> נוצר גירעון לא ממומן של ${fmtMoney(sim.deficit)}. מקור: ${Object.entries(sim.deficitReasons).map(([k,v])=>`${k} ${fmtMoney(v)}`).join(' | ')}`);
    const calculatedFields=buildPurchaseCalculatedFields({plan,stats,purchase:r.details&&r.details.purchase,actualEquity:r.actualEquity,initialInvest:r.initialInvest});
    return createScenarioResult({slot,type,name,netWorth:r.netWorth,realNet:r.realNet,propertyFinal:r.propertyFinal,mortgageBalance:r.mortgageBalance,selling:r.selling,investmentNet:r.investmentNet,investmentGross:r.investmentGross,investmentTax:r.investmentTax,investmentGain:r.investmentGain,initialInvest:r.initialInvest,monthlyDeposits:r.monthlyDeposits,monthlyTargetInvestment:r.monthlyTargetInvestment,deficit:r.deficit,deficitReasons:r.deficitReasons,monthsOver:r.monthsOver,maxMonthlyOver:r.maxMonthlyOver,totalMonthlyOver:r.totalMonthlyOver,totalHousing:r.totalHousing,totalFreeCash:r.totalFreeCash,totalHousingSurplus:r.totalHousingSurplus,totalNetMonthlyToInvest:r.totalNetMonthlyToInvest,mortgagePayment:r.mortgagePayment,actualEquity:r.actualEquity,entryCosts:r.entryCosts,details:r.details,warnings,calculatedFields});
  }
  if(type==='case3'){
    const r=calculateInvestmentPropertyScenario(scenarioInput);
    const plan=r.plan,stats=r.stats,manualPayment=r.manualPayment,sim=r.sim;
    if(plan.desired>plan.bankMax)warnings.push(`<span class="bad">מימון:</span> המשכנתה שנדרשה גבוהה ממגבלת הבנק. המודל משתמש במקסימום בנקאי ומציג פער אם חסר הון.`);
    if(manualPayment>0&&manualPayment<stats.calc*0.85)warnings.push(`<span class="warn">משכנתה:</span> ההחזר הידני נמוך משמעותית מהחזר שפיצר המחושב.`);
    if(sim.monthsOver>0)warnings.push(`<span class="warn">תקציב דיור:</span> קיימת חריגה ב-${sim.monthsOver} חודשים. חריגה חודשית מקסימלית: ${fmtMoney(sim.maxMonthlyOver)}.`);
    if(sim.deficit>0)warnings.push(`<span class="bad">גירעון:</span> נוצר גירעון לא ממומן של ${fmtMoney(sim.deficit)}. מקור: ${Object.entries(sim.deficitReasons).map(([k,v])=>`${k} ${fmtMoney(v)}`).join(' | ')}`);
    const calculatedFields=buildPurchaseCalculatedFields({plan,stats,purchase:r.details&&r.details.purchase,actualEquity:r.actualEquity,initialInvest:r.initialInvest,extras:{netRentAvg:r.netRentAvg,rentGap:r.rentGap}});
    return createScenarioResult({slot,type,name,netWorth:r.netWorth,realNet:r.realNet,propertyFinal:r.propertyFinal,mortgageBalance:r.mortgageBalance,selling:r.selling,investmentNet:r.investmentNet,investmentGross:r.investmentGross,investmentTax:r.investmentTax,investmentGain:r.investmentGain,initialInvest:r.initialInvest,monthlyDeposits:r.monthlyDeposits,monthlyTargetInvestment:r.monthlyTargetInvestment,deficit:r.deficit,deficitReasons:r.deficitReasons,monthsOver:r.monthsOver,maxMonthlyOver:r.maxMonthlyOver,totalMonthlyOver:r.totalMonthlyOver,totalHousing:r.totalHousing,totalFreeCash:r.totalFreeCash,totalHousingSurplus:r.totalHousingSurplus,totalNetMonthlyToInvest:r.totalNetMonthlyToInvest,mortgagePayment:r.mortgagePayment,actualEquity:r.actualEquity,entryCosts:r.entryCosts,details:r.details,warnings,calculatedFields,netRentAvg:r.netRentAvg,rentGap:r.rentGap});
  }
  if(type==='case4'){
    const r=calculateRentAndInvestScenario(scenarioInput);
    const sim=r.sim;
    if(sim.monthsOver>0)warnings.push(`<span class="warn">תקציב דיור:</span> קיימת חריגה ב-${sim.monthsOver} חודשים. חריגה חודשית מקסימלית: ${fmtMoney(sim.maxMonthlyOver)}.`);
    if(sim.deficit>0)warnings.push(`<span class="bad">גירעון:</span> נוצר גירעון לא ממומן של ${fmtMoney(sim.deficit)}. מקור: ${Object.entries(sim.deficitReasons).map(([k,v])=>`${k} ${fmtMoney(v)}`).join(' | ')}`);
    const calculatedFields=buildRentInvestCalculatedFields({moveCountUsed:r.moveCountUsed,movingTotal:r.movingTotal,avgRent:r.avgRent,initialInvest:r.initialInvest});
    return createScenarioResult({slot,type,name,netWorth:r.netWorth,realNet:r.realNet,propertyFinal:r.propertyFinal,mortgageBalance:r.mortgageBalance,selling:r.selling,investmentNet:r.investmentNet,investmentGross:r.investmentGross,investmentTax:r.investmentTax,investmentGain:r.investmentGain,initialInvest:r.initialInvest,monthlyDeposits:r.monthlyDeposits,monthlyTargetInvestment:r.monthlyTargetInvestment,deficit:r.deficit,deficitReasons:r.deficitReasons,monthsOver:r.monthsOver,maxMonthlyOver:r.maxMonthlyOver,totalMonthlyOver:r.totalMonthlyOver,totalHousing:r.totalHousing,totalFreeCash:r.totalFreeCash,totalHousingSurplus:r.totalHousingSurplus,totalNetMonthlyToInvest:r.totalNetMonthlyToInvest,mortgagePayment:r.mortgagePayment,actualEquity:r.actualEquity,entryCosts:r.entryCosts,details:r.details,warnings,calculatedFields,moveCountUsed:r.moveCountUsed,movingTotal:r.movingTotal,avgRent:r.avgRent});
  }
  return null;
}

// ARCHITECTURE NOTE:
// calculateSlot is the UI-bound wrapper around calculateScenarioFromInput.
// It reads the current form boundary, builds ScenarioInput, and returns ScenarioResult.
// It must not write presentation data to the DOM (no setCalc / setWarn).
// UI updates occur only after ScenarioResult is returned (see calculateAll).
// case2 remains transitional/legacy until rebuilt.
function calculateSlot(slot,g){
  const type=raw(`slot${slot}_type`)||'none';
  const name=raw(`slot${slot}_name`)||typeNames[type];
  if(type==='none'){delete scenarioInputsBySlot[slot];return null;}
  const monthlyTargetInvestment=getSlotVal(slot,'monthlyInvestment');
  const scenarioData=readScenarioData(slot,type);
  const scenarioInput=createScenarioInput({user:g.user,market:g.market,slot,type,name,monthlyTargetInvestment,scenarioData});
  scenarioInputsBySlot[slot]=scenarioInput;
  return calculateScenarioFromInput(scenarioInput);
}
// Order: globals → calculate ScenarioResults → store → apply presentation → render outputs.
function calculateAll(){const g=globals();results=[];scenarioInputsBySlot={};for(let i=1;i<=slotCount;i++){const r=calculateSlot(i,g);if(r)results.push(r)}for(const r of results)applyScenarioPresentation(r);renderOutputs(results,g);return results}

configureScenarioForm({
  slotCount,
  typeNames,
  calculateAll,
  addInputListeners,
  changeSlotType,
  handleInputChange
});
configureResultsView({
  typeNames,
  renderComparison: (resultsArg, g) => renderComparison(resultsArg, g, {
    findBreakEvenRent,
    calculateScenarioFromInput,
    getScenarioInput: (slot) => scenarioInputsBySlot[slot]
  })
});
configureEventBindings({
  slotCount,
  calculateAll,
  buildAssumptions,
  applyScenarioToUsed,
  renderInitialSlots
});
configureAppStorage({
  renderSlots,
  calculateAll
});
configureAssumptionProfiles({
  calculateAll,
  applyScenarioToUsed
});
configureCsvExport({
  calculateAll,
  getResults: () => results,
  typeNames
});
registerDomReady();

// ARCHITECTURE NOTE:
// This window exposure is a temporary compatibility layer for existing inline HTML onclick handlers.
// The long-term goal is to remove inline onclick attributes and replace them with centralized JavaScript event listeners.
// Any future refactoring that touches this area must explicitly review this note before changing or removing the compatibility layer.
window.calculateAll = calculateAll;
window.saveData = saveData;
window.loadData = loadData;
window.resetData = resetData;
window.exportCsv = exportCsv;
window.applyScenarioToUsed = applyScenarioToUsed;
window.saveAssumptionProfile = saveAssumptionProfile;
window.deleteAssumptionProfile = deleteAssumptionProfile;
window.toggleQuickCalc = toggleQuickCalc;
window.calcClear = calcClear;
window.calcBack = calcBack;
window.calcAppend = calcAppend;
window.calcEval = calcEval;
window.changeSlotType = changeSlotType;
window.handleInputChange = handleInputChange;
