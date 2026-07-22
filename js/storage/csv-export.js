// ARCHITECTURE NOTE:
// This module owns export only.
// It must never calculate business values.
// Any future refactoring touching this module must explicitly review this note.

let calculateAll = () => {};
let getResults = () => [];
let typeNames = {};

export function configureCsvExport(deps){
  calculateAll = deps.calculateAll;
  getResults = deps.getResults;
  typeNames = deps.typeNames;
}

export function exportCsv(){calculateAll();const results=getResults();const rows=[['שם','סוג','הון נטו','הון נטו ריאלי','השקעות נטו','גירעון','חודשים בחריגה']];for(const r of results)rows.push([r.name,typeNames[r.type],Math.round(r.netWorth),Math.round(r.realNet),Math.round(r.investmentNet),Math.round(r.deficit),r.monthsOver]);const csv=rows.map(r=>r.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(',')).join('\n');const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='real_estate_comparison_v22.csv';a.click();URL.revokeObjectURL(a.href)}
