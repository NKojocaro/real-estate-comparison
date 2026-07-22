import { parseInputNumber } from './numbers.js';

function el(id){return document.getElementById(id)}function getInput(id){const e=el(id);return e?parseInputNumber(e.value):0}function raw(id){const e=el(id);return e?String(e.value).trim():''}function hasInput(id){return raw(id)!==''}function setInput(id,v){const e=el(id);if(e)e.value=Number.isFinite(v)?Number(v).toLocaleString('en-US',{maximumFractionDigits:4}):v}function esc(s){return String(s).replace(/[&<>'"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','\"':'&quot;'}[ch]||ch))}

export { el, getInput, raw, hasInput, setInput, esc };
