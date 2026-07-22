// ARCHITECTURE NOTE:
// Responsible only for displaying already calculated results.
// It must not calculate net worth or modify result objects.
// Any future refactoring touching this module must explicitly review this note.

import { el } from '../core/dom.js';
import { fmtMoney, fmtNum } from '../core/numbers.js';

let typeNames = {};
let renderComparison = () => {};

export function configureResultsView(deps){
  typeNames = deps.typeNames;
  renderComparison = deps.renderComparison;
}

export function renderOutputs(results, g){const out=el('outputs');out.innerHTML='';if(!results.length){out.innerHTML='<p class="subtle">לא נבחרו חלופות להשוואה.</p>';return}const max=Math.max(...results.map(r=>r.netWorth)),min=Math.min(...results.map(r=>r.netWorth));for(const r of results){const cls=r.netWorth===max?' best':r.netWorth===min?' low':'';out.insertAdjacentHTML('beforeend',`<div class="metric${cls}"><div class="name">${r.name}</div><div class="value">${fmtMoney(r.netWorth)}</div><div class="desc">ריאלי: ${fmtMoney(r.realNet)} · השקעות נטו: ${fmtMoney(r.investmentNet)} · גירעון: ${fmtMoney(r.deficit)}</div></div>`)}renderSummary(results);renderComparison(results,g)}
export function renderSummary(results){const head=el('summaryHead');const tb=el('summaryTable').querySelector('tbody');head.innerHTML='<th>מדד</th>'+results.map(r=>`<th>${r.name}</th>`).join('');const rows=[['סוג מקרה',r=>typeNames[r.type]],['הון נטו בסוף',r=>fmtMoney(r.netWorth)],['הון נטו ריאלי',r=>fmtMoney(r.realNet)],['שווי נכס בסוף',r=>fmtMoney(r.propertyFinal)],['יתרת משכנתה בסוף',r=>fmtMoney(r.mortgageBalance)],['עלות מכירה רעיונית/מסים',r=>fmtMoney(r.selling)],['הון שננעל בנדל״ן',r=>fmtMoney(r.actualEquity)],['עלויות רכישה וכניסה',r=>fmtMoney(r.entryCosts)],['יתרת הון התחלתית להשקעות',r=>fmtMoney(r.initialInvest)],['הפקדות חודשיות מצטברות להשקעות',r=>fmtMoney(r.monthlyDeposits)],['שווי השקעות נטו בסוף',r=>fmtMoney(r.investmentNet)],['מס רווחי הון משוער',r=>fmtMoney(r.investmentTax)],['גירעון לא ממומן',r=>fmtMoney(r.deficit)],['חודשים בחריגה מתקציב הדיור',r=>fmtNum(r.monthsOver)],['חריגה חודשית מקסימלית מתקציב הדיור',r=>fmtMoney(r.maxMonthlyOver)],['הון תזרימי פנוי שהוזרם בתקופה',r=>fmtMoney(r.totalFreeCash)],['עודף דיור שהופנה להשקעות',r=>fmtMoney(r.totalHousingSurplus)],['תזרים חודשי נטו מצטבר להשקעות',r=>fmtMoney(r.totalNetMonthlyToInvest)],['החזר משכנתה חודשי',r=>fmtMoney(r.mortgagePayment)],['סך תזרים דיור/נדל״ן נטו בתקופה',r=>fmtMoney(r.totalHousing)],['השקעה חודשית נוספת שהוזנה',r=>fmtMoney(r.monthlyTargetInvestment)]];tb.innerHTML=rows.map(row=>`<tr><td class="label">${row[0]}</td>${results.map(r=>`<td>${row[1](r)}</td>`).join('')}</tr>`).join('')}
