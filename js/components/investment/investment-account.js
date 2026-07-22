// ARCHITECTURE NOTE:
// This module represents the single investment account currently used by every comparison scenario.
// In version 22 the account is modeled as a general capital-market investment using one average return and one capital-gains tax rate.
// The account receives remaining initial equity and monthly surplus after scenario costs.
// Future versions may support multiple investment accounts or investment types, but this task must not implement them.
// Any future refactoring touching this module must explicitly review this note.

export function createInvestmentAccount(initial){
  const state={account:Math.max(0,initial),basis:Math.max(0,initial),deficit:Math.max(0,-initial),deficitReasons:{},monthlyDeposits:0};
  if(initial<0)state.deficitReasons['חסר הון עצמי בתחילת הדרך']=Math.abs(initial);
  return state;
}

export function depositToInvestmentAccount(state,amount){
  amount=Math.max(0,amount);
  if(amount>0){state.account+=amount;state.basis+=amount;state.monthlyDeposits+=amount}
}

export function withdrawFromInvestmentAccount(state,amount,reason){
  amount=Math.max(0,amount);
  if(amount===0)return;
  const before=state.account;
  if(before>=amount){
    const basisReduction=before>0?state.basis*(amount/before):0;
    state.account-=amount;
    state.basis=Math.max(0,state.basis-basisReduction);
  }else{
    state.account=0;
    state.basis=0;
    state.deficit+=amount-before;
    state.deficitReasons[reason]=(state.deficitReasons[reason]||0)+(amount-before);
  }
}

export function growInvestmentAccount(state,monthlyRate){
  state.account*=1+monthlyRate;
  state.basis=Math.min(state.basis,state.account);
}

export function finalizeInvestmentAccount(state,capitalTaxPct){
  const gain=Math.max(0,state.account-state.basis);
  const tax=gain*(capitalTaxPct/100);
  const net=Math.max(0,state.account-tax);
  return{gross:state.account,net,tax,gain,basis:state.basis,deficit:state.deficit,deficitReasons:state.deficitReasons,monthlyDeposits:state.monthlyDeposits};
}
