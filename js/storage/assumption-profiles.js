// ARCHITECTURE NOTE:
// This module owns persistence of assumption profiles only.
// It does not own market assumptions.
// Any future refactoring touching this module must explicitly review this note.

import { el, raw, getInput, esc } from '../core/dom.js';
import { assumptionDefs } from '../inputs/market-data.js';

const ASSUMPTION_PROFILE_KEY="realEstateAssumptionProfilesV18";
const ASSUMPTION_PROFILE_FALLBACK_KEYS=["realEstateAssumptionProfilesV17"];

let calculateAll = () => {};
let applyScenarioToUsed = () => {};

export function configureAssumptionProfiles(deps){
  calculateAll = deps.calculateAll;
  applyScenarioToUsed = deps.applyScenarioToUsed;
}

function builtInScenarioOptions(){return [['conservative','שמרני'],['base','בסיס'],['optimistic','אופטימי'],['average','ממוצע בין התרחישים'],['manual','ידני — לא לדרוס ערכים פעילים']]}
export function getProfiles(){try{let rawProfile=localStorage.getItem(ASSUMPTION_PROFILE_KEY);if(!rawProfile){for(const k of ASSUMPTION_PROFILE_FALLBACK_KEYS||[]){rawProfile=localStorage.getItem(k);if(rawProfile)break}}return JSON.parse(rawProfile||'{}')||{}}catch(e){return {}}}
function setProfiles(profiles){localStorage.setItem(ASSUMPTION_PROFILE_KEY,JSON.stringify(profiles||{}))}
export function refreshScenarioSelect(selected){const sel=el('scenarioSelect');if(!sel)return;const cur=selected||sel.value||'base';let html=builtInScenarioOptions().map(o=>`<option value="${o[0]}">${o[1]}</option>`).join('');const profiles=getProfiles();const names=Object.keys(profiles).sort((a,b)=>a.localeCompare(b,'he'));if(names.length){html+=`<optgroup label="פרופילים שמורים">`+names.map(n=>`<option value="profile:${esc(n)}">${esc(n)}</option>`).join('')+`</optgroup>`}sel.innerHTML=html;if([...sel.options].some(o=>o.value===cur))sel.value=cur;else sel.value='base'}
export function saveAssumptionProfile(){const name=raw('profileName');if(!name){alert('צריך להזין שם לפרופיל');return}const profiles=getProfiles();const vals={};for(const def of assumptionDefs)vals[def[0]]=getInput(def[0]+'_used');profiles[name]=vals;setProfiles(profiles);refreshScenarioSelect('profile:'+name);alert('פרופיל ההנחות נשמר בדפדפן');calculateAll()}
export function deleteAssumptionProfile(){const sc=el('scenarioSelect').value;if(!sc.startsWith('profile:')){alert('בחר פרופיל שמור למחיקה');return}const name=sc.slice(8);if(!confirm('למחוק את פרופיל ההנחות "'+name+'"?'))return;const profiles=getProfiles();delete profiles[name];setProfiles(profiles);refreshScenarioSelect('base');applyScenarioToUsed()}
