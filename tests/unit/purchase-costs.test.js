import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcPurchaseCosts } from '../../js/components/property/purchase-costs.js';
import { optionalNumber, optionalRaw } from '../../js/contracts/scenario-data.js';
import { assertWithinTolerance } from '../helpers/tolerance.js';

const market = { vatPct: 18, brokerPct: 1.5, lawyerPct: 0.75, mortgageFixedCost: 15000, registryFixedCost: 10000 };

function basePurchaseCosts(overrides = {}) {
  return Object.assign({
    taxStatus: 'single',
    manualPurchaseTax: optionalRaw(''),
    brokerPct: optionalNumber(0, false),
    lawyerPct: optionalNumber(0, false),
    mortgageFixedCost: optionalNumber(0, false),
    registryFixedCost: optionalNumber(0, false),
    manualRequiredCosts: optionalRaw(''),
    inspectionCost: 0,
    advisorCost: 0,
    renovationCost: 0,
    furnitureCost: 0,
    extraCosts: 0
  }, overrides);
}

test('calcPurchaseCosts: empty brokerPct/lawyerPct fall back to market assumptions', () => {
  const r = calcPurchaseCosts({ type: 'case1', price: 2200000, market, purchaseCosts: basePurchaseCosts() });
  assertWithinTolerance(r.tax, 7743.925, 'tax');
  assertWithinTolerance(r.brokerCost, 38940, 'brokerCost');
  assertWithinTolerance(r.lawyerCost, 19470, 'lawyerCost');
  assertWithinTolerance(r.total, 91153.925, 'total');
});

test('calcPurchaseCosts: explicit brokerPct of 0 overrides the market fallback to zero broker cost', () => {
  const r = calcPurchaseCosts({
    type: 'case1',
    price: 2200000,
    market,
    purchaseCosts: basePurchaseCosts({ brokerPct: optionalNumber(0, true) })
  });
  assertWithinTolerance(r.brokerCost, 0, 'brokerCost (explicit zero)');
  assertWithinTolerance(r.total, 52213.925, 'total');
});

test('calcPurchaseCosts: taxStatus "none" produces zero purchase tax', () => {
  const r = calcPurchaseCosts({ type: 'case1', price: 2200000, market, purchaseCosts: basePurchaseCosts({ taxStatus: 'none' }) });
  assertWithinTolerance(r.tax, 0, 'tax');
});

test('calcPurchaseCosts: manualRequiredCosts raw override replaces the summed required costs', () => {
  const r = calcPurchaseCosts({
    type: 'case1',
    price: 2200000,
    market,
    purchaseCosts: basePurchaseCosts({ manualRequiredCosts: optionalRaw('50000') })
  });
  assertWithinTolerance(r.required, 50000, 'required (manual override)');
  assertWithinTolerance(r.total, 50000, 'total (no optional costs in this fixture)');
});

test('calcPurchaseCosts: contractorLegalCost and upgrades only apply to case2', () => {
  const purchaseCosts = basePurchaseCosts({
    contractorLegalCost: optionalNumber(0, false),
    upgrades: 5000
  });
  const case1Result = calcPurchaseCosts({ type: 'case1', price: 2200000, market: Object.assign({ contractorLegalCost: 7000 }, market), purchaseCosts });
  const case2Result = calcPurchaseCosts({ type: 'case2', price: 2200000, market: Object.assign({ contractorLegalCost: 7000 }, market), purchaseCosts });
  assertWithinTolerance(case1Result.contractorLegal, 0, 'case1 contractorLegal ignored');
  assertWithinTolerance(case2Result.contractorLegal, 7000, 'case2 contractorLegal applied via market fallback');
  assert.equal(case1Result.total < case2Result.total, true, 'case2 total includes contractorLegal + upgrades, case1 does not');
});
