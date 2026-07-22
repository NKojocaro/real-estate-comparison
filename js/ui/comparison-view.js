// ARCHITECTURE NOTE:
// Responsible only for presenting comparisons and requesting break-even calculations.
// Break-even calculation remains in the results layer.
// Any future refactoring touching this module must explicitly review this note.

import { el } from '../core/dom.js';
import { fmtMoney } from '../core/numbers.js';

export function renderComparison(results, g, { findBreakEvenRent, calculateScenarioFromInput, getScenarioInput }) {
  const cards = el('comparisonCards');
  const tb = el('comparisonTable').querySelector('tbody');
  cards.innerHTML = '';
  tb.innerHTML = '';
  if (!results.length) return;
  let baselineIdxRaw = el('compareBaseline').value;
  let base;
  if (baselineIdxRaw === 'min') base = results.reduce((a, b) => (a.netWorth < b.netWorth ? a : b));
  else if (baselineIdxRaw === 'max') base = results.reduce((a, b) => (a.netWorth > b.netWorth ? a : b));
  else base = results[Number(baselineIdxRaw)] || results[0];
  for (const r of results) {
    const diff = r.netWorth - base.netWorth;
    cards.insertAdjacentHTML(
      'beforeend',
      `<div class="metric"><div class="name">${r.name} מול ${base.name}</div><div class="value">${fmtMoney(diff)}</div><div class="desc">פער חיובי = עדיף ביחס לחלופת הבסיס</div></div>`
    );
  }
  const rows = [];
  for (const r of results) {
    if (r === base) continue;
    rows.push([`פער ${r.name} מול ${base.name}`, fmtMoney(r.netWorth - base.netWorth), 'הפרש בשורה התחתונה הנומינלית']);
    if (r.type === 'case3' || r.type === 'case4') {
      const scenarioInput = getScenarioInput(r.slot);
      const breakRent = findBreakEvenRent({
        scenarioInput,
        targetNetWorth: base.netWorth,
        calculateScenario: calculateScenarioFromInput
      });
      rows.push([`שכירות איזון ב-${r.name}`, fmtMoney(breakRent), `אומדן שכירות חודשית התחלתית שתאזן מול ${base.name}`]);
    }
  }
  tb.innerHTML = rows.map(x => `<tr><td class="label">${x[0]}</td><td>${x[1]}</td><td>${x[2]}</td></tr>`).join('');
}
