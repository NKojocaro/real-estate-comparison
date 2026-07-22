// ARCHITECTURE NOTE:
// Independent utility UI, unrelated to the financial engine.
// Any future refactoring touching this module must explicitly review this note.

import { el } from '../core/dom.js';

export function toggleQuickCalc(force){const box=el('quickCalculator'),btn=el('calcToggle');const open=force===undefined?!box.classList.contains('open'):!!force;box.classList.toggle('open',open);btn.setAttribute('aria-expanded',String(open))}
export function calcAppend(x){el('quickCalcDisplay').value+=x}
export function calcClear(){el('quickCalcDisplay').value=''}
export function calcBack(){const d=el('quickCalcDisplay');d.value=d.value.slice(0,-1)}
export function calcEval(){const d=el('quickCalcDisplay');try{const expr=d.value.replace(/%/g,'/100');if(!/^[0-9+\-*/().\s]+$/.test(expr))throw new Error('bad');d.value=String(Function('return ('+expr+')')())}catch(e){d.value='שגיאה'}}
