// ARCHITECTURE NOTE:
// purchase-costs.js is a pure business component.
// It receives structured purchase-cost inputs (from ScenarioData.purchaseCosts plus price, type, and market assumptions).
// It performs calculations only and returns plain result objects.
// It must not read or write the DOM, build HTML field IDs, or know that HTML exists.
// UI calculated-field updates belong in the orchestration/UI layer.
// Any future refactoring touching this module must explicitly review this note.

import { parseInputNumber } from '../../core/numbers.js';

function marginalTax(price, brackets) {
  let tax = 0, prev = 0;
  for (const [limit, rate] of brackets) {
    const top = Number.isFinite(limit) ? limit : price;
    const chunk = Math.max(0, Math.min(price, top) - prev);
    tax += chunk * rate / 100;
    prev = top;
    if (price <= top) break;
  }
  return Math.max(0, tax);
}

function autoPurchaseTax(price, status) {
  if (status === 'none') return 0;
  if (status === 'additional') return marginalTax(price, [[6055070, 8], [Infinity, 10]]);
  return marginalTax(price, [[1978745, 0], [2347040, 3.5], [6055070, 5], [20183565, 8], [Infinity, 10]]);
}

function resolveOptionalNumber(field, fallback) {
  return field && field.provided ? field.value : fallback;
}

/**
 * @param {{ type: string, price: number, market: object, purchaseCosts: object }} input
 */
function calcPurchaseCosts({ type, price, market, purchaseCosts }) {
  const g = market;
  const pc = purchaseCosts;
  const vat = 1 + (g.vatPct || 0) / 100;
  const status = pc.taxStatus || 'single';
  const manualTax = pc.manualPurchaseTax || { raw: '', provided: false };
  const tax = (status === 'manual' || manualTax.provided)
    ? parseInputNumber(manualTax.raw)
    : autoPurchaseTax(price, status);
  const brokerPct = resolveOptionalNumber(pc.brokerPct, g.brokerPct || 0);
  const lawyerPct = resolveOptionalNumber(pc.lawyerPct, g.lawyerPct || 0);
  const brokerCost = price * brokerPct / 100 * vat;
  const lawyerCost = price * lawyerPct / 100 * vat;
  const mortgageFixed = resolveOptionalNumber(pc.mortgageFixedCost, g.mortgageFixedCost || 0);
  const registryFixed = resolveOptionalNumber(pc.registryFixedCost, g.registryFixedCost || 0);
  const contractorLegal = type === 'case2'
    ? resolveOptionalNumber(pc.contractorLegalCost, g.contractorLegalCost || 0)
    : 0;
  let required = tax + brokerCost + lawyerCost + mortgageFixed + registryFixed + contractorLegal;
  const manualRequired = pc.manualRequiredCosts || { raw: '', provided: false };
  if (manualRequired.provided) required = parseInputNumber(manualRequired.raw);
  const optionalCosts = (pc.inspectionCost || 0)
    + (pc.advisorCost || 0)
    + (pc.renovationCost || 0)
    + (pc.furnitureCost || 0)
    + (pc.extraCosts || 0)
    + (type === 'case2' ? (pc.upgrades || 0) : 0);
  const total = required + optionalCosts;
  return {
    tax,
    brokerCost,
    lawyerCost,
    mortgageFixed,
    registryFixed,
    contractorLegal,
    required,
    optional: optionalCosts,
    total,
    status,
    brokerPct,
    lawyerPct
  };
}

export { calcPurchaseCosts };
