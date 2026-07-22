// ARCHITECTURE NOTE:
// Cashflow owns timing, monthly flows, one-time events, and housing-budget tracking.
// Investment Account owns balance, deposits, withdrawals, tax basis, growth, deficit, and final tax.
// The current numerical behavior must remain identical to version 22.
// Any future refactoring touching this module must explicitly review this note.

import { createInvestmentAccount, depositToInvestmentAccount, withdrawFromInvestmentAccount, growInvestmentAccount, finalizeInvestmentAccount } from '../investment/investment-account.js';

function simulateInvestment({initial,months,monthlyRate,capitalTaxPct,monthlyHousingBudget,freeMonthlyCash,monthlyHousingFn,monthlyTargetInvestment,events}){
  const account=createInvestmentAccount(initial);
  const flow={monthsOver:0,maxMonthlyOver:0,totalMonthlyOver:0,totalHousing:0,totalTargetInvest:0,totalFreeCash:0,totalHousingSurplus:0,totalNetMonthlyToInvest:0};
  const byMonth={};
  for(const ev of events||[]){const m=Math.max(0,Math.min(months-1,Math.round(ev.month||0)));(byMonth[m]=byMonth[m]||[]).push(ev)}
  for(let m=0;m<months;m++){
    if(byMonth[m])for(const ev of byMonth[m])withdrawFromInvestmentAccount(account,ev.amount,ev.reason||'עלויות חד־פעמיות');
    const housing=monthlyHousingFn?Number(monthlyHousingFn(m)||0):0;
    const target=Math.max(0,monthlyTargetInvestment||0);
    const freeCash=Math.max(0,freeMonthlyCash||0);
    flow.totalHousing+=housing;
    flow.totalTargetInvest+=target;
    flow.totalFreeCash+=freeCash;
    const housingGap=(monthlyHousingBudget||0)-housing;
    if(housingGap<0){const over=-housingGap;flow.monthsOver++;flow.maxMonthlyOver=Math.max(flow.maxMonthlyOver,over);flow.totalMonthlyOver+=over}
    else{flow.totalHousingSurplus+=housingGap}
    const monthlyToInvest=housingGap+freeCash+target;
    flow.totalNetMonthlyToInvest+=monthlyToInvest;
    if(monthlyToInvest>=0){depositToInvestmentAccount(account,monthlyToInvest)}
    else{withdrawFromInvestmentAccount(account,-monthlyToInvest,'חריגה נטו אחרי הון תזרימי פנוי')}
    growInvestmentAccount(account,monthlyRate);
  }
  const finalized=finalizeInvestmentAccount(account,capitalTaxPct);
  return{gross:finalized.gross,net:finalized.net,tax:finalized.tax,gain:finalized.gain,basis:finalized.basis,deficit:finalized.deficit,deficitReasons:finalized.deficitReasons,monthlyDeposits:finalized.monthlyDeposits,monthsOver:flow.monthsOver,maxMonthlyOver:flow.maxMonthlyOver,totalMonthlyOver:flow.totalMonthlyOver,totalHousing:flow.totalHousing,totalTargetInvest:flow.totalTargetInvest,totalFreeCash:flow.totalFreeCash,totalHousingSurplus:flow.totalHousingSurplus,totalNetMonthlyToInvest:flow.totalNetMonthlyToInvest};
}

export { simulateInvestment };
