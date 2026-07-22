// ARCHITECTURE NOTE:
// This module owns persistence of the complete calculator state.
// Business calculations remain outside.
// Any future refactoring touching this module must explicitly review this note.

import { el } from '../core/dom.js';

let renderSlots = () => {};
let calculateAll = () => {};

export function configureAppStorage(deps){
  renderSlots = deps.renderSlots;
  calculateAll = deps.calculateAll;
}

export function collectData(){const data={};document.querySelectorAll('input,select').forEach(x=>{data[x.id]=x.value});return data}
export function applyData(data){if(data&&data.monthlyBudget&&!data.monthlyHousingBudget)data.monthlyHousingBudget=data.monthlyBudget;for(const [id,v] of Object.entries(data||{})){const x=el(id);if(x)x.value=v}renderSlots();for(const [id,v] of Object.entries(data||{})){const x=el(id);if(x)x.value=v}calculateAll()}
export function saveData(){localStorage.setItem('realEstateCompareV22',JSON.stringify(collectData()));alert('הנתונים נשמרו בדפדפן')}
export function loadData(){let s=localStorage.getItem('realEstateCompareV22')||localStorage.getItem('realEstateCompareV18')||localStorage.getItem('realEstateCompareV17')||localStorage.getItem('realEstateCompareV16');if(!s){alert('לא נמצאה שמירה');return}applyData(JSON.parse(s))}
export function resetData(){if(confirm('לאפס את כל הנתונים?')){localStorage.removeItem('realEstateCompareV22');location.reload()}}
