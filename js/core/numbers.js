const moneyFmt = new Intl.NumberFormat('he-IL',{style:'currency',currency:'ILS',maximumFractionDigits:0});
const numFmt = new Intl.NumberFormat('he-IL',{maximumFractionDigits:0});
const pctFmt = new Intl.NumberFormat('he-IL',{maximumFractionDigits:2});
function parseInputNumber(raw){if(raw===null||raw===undefined)return 0;let s=String(raw).trim();if(!s)return 0;s=s.replace(/,/g,'').replace(/₪/g,'').replace(/%/g,'').trim();const lower=s.toLowerCase();let mult=1;if(lower.endsWith('k')||lower.endsWith('אלף')){mult=1000;s=s.replace(/k$/i,'').replace(/אלף$/,'').trim()}else if(lower.endsWith('m')||lower.endsWith('מ')||lower.endsWith('מליון')||lower.endsWith('מיליון')){mult=1000000;s=s.replace(/m$/i,'').replace(/מ$/,'').replace(/מליון$/,'').replace(/מיליון$/,'').trim()}const n=Number(s);return Number.isFinite(n)?n*mult:0}
function fmtMoney(n){return moneyFmt.format(Math.round(n||0))}function fmtNum(n){return numFmt.format(Math.round(n||0))}function fmtPct(n){return pctFmt.format(n||0)+'%'}

export { moneyFmt, numFmt, pctFmt, parseInputNumber, fmtMoney, fmtNum, fmtPct };
