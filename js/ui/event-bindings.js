// ARCHITECTURE NOTE:
// Transitional event layer for the existing DOM-based interface.
// Inline handlers remain temporarily for compatibility.
// Future migration to centralized event listeners must explicitly review this note.
// Any future refactoring touching this module must explicitly review this note.

import { el, raw, hasInput } from '../core/dom.js';

let slotCount = 3;
let calculateAll = () => {};
let buildAssumptions = () => {};
let applyScenarioToUsed = () => {};
let renderInitialSlots = () => {};

export function configureEventBindings(deps){
  slotCount = deps.slotCount;
  calculateAll = deps.calculateAll;
  buildAssumptions = deps.buildAssumptions;
  applyScenarioToUsed = deps.applyScenarioToUsed;
  renderInitialSlots = deps.renderInitialSlots;
}

export function handleInputChange(e){if(e&&e.target&&e.target.id==='years')refreshMoveDefaults();calculateAll()}
export function addInputListeners(){document.querySelectorAll('input,select').forEach(x=>{if(!x.dataset.bound){x.dataset.bound='1';x.addEventListener('input',handleInputChange);x.addEventListener('change',handleInputChange)}})}
export function refreshMoveDefaults(){for(let i=1;i<=slotCount;i++){const type=raw(`slot${i}_type`);if((type==='case3'||type==='case4')&&!hasInput(`alt${i}_moveCount`)){/* calculation will use new default */}}}
export function init(){buildAssumptions();applyScenarioToUsed();for(let i=1;i<=slotCount;i++){if(!el(`slot${i}_type`)){/* later */}}renderInitialSlots();addInputListeners();calculateAll()}
export function registerDomReady(){window.addEventListener('DOMContentLoaded',init)}
