// ARCHITECTURE NOTE:
// Drives the real, unmodified calculateInvestmentPropertyScenario directly (case3 is
// already DOM-independent). See tests/scenarios/case1.test.js for the field-mapping
// rationale — identical approach applied here.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateInvestmentPropertyScenario } from '../../js/scenarios/investment-property.js';
import { optionalNumber, optionalRaw, createCase3ScenarioData } from '../../js/contracts/scenario-data.js';
import { createUserInputs } from '../../js/contracts/user-inputs.js';
import { createMarketData } from '../../js/contracts/market-data.js';
import { loadGoldenBaseline } from '../helpers/fixture-loader.js';
import { assertWithinTolerance } from '../helpers/tolerance.js';
import { assertScenarioResult } from '../helpers/field-maps.js';
import { buildUserInputs, buildMarketData, buildCase3ScenarioData } from '../helpers/build-scenario-data.js';

const baseline = loadGoldenBaseline();

function compare(actual, expected, note) {
  assertScenarioResult('case3', actual, expected, { note });
  for (const key of Object.keys(expected)) {
    if (key === 'deficitReasons') {
      assert.deepEqual(actual.deficitReasons, expected.deficitReasons, `${note} deficitReasons`);
    } else if (Object.prototype.hasOwnProperty.call(actual, key) && typeof expected[key] === 'number') {
      assertWithinTolerance(actual[key], expected[key], `${note} ${key}`);
    }
  }
}

test('case3 (default happy path): matches the golden baseline exactly', () => {
  const fixture = baseline.cases.case3;
  const user = buildUserInputs(baseline.activeDefaults.userInputs);
  const market = buildMarketData(baseline.activeDefaults.marketDataActive);
  const scenarioData = buildCase3ScenarioData(fixture.inputs);
  const actual = calculateInvestmentPropertyScenario({ user, market, slot: fixture.slot, type: 'case3', name: fixture.name, monthlyTargetInvestment: fixture.inputs.monthlyInvestment, scenarioData });
  compare(actual, fixture.results, 'case3 default');
});

test('case3 manual override (rentalIncome.manualVacancy + manualRentTax): matches riskMatrixFixtures', () => {
  const fixture = baseline.riskMatrixFixtures.case3_manual_override;
  const user = createUserInputs(fixture.userInputs);
  const market = createMarketData(baseline.activeDefaults.marketDataActive);
  const scenarioData = createCase3ScenarioData({
    property: { price: 1500000, plannedEquity: 450000, endTaxes: 0, manualMaintenance: optionalNumber(0, false), manualSelling: optionalNumber(0, false) },
    financing: { mortgageYears: 25, ltvLimit: 75, manualMortgage: optionalRaw(''), manualPayment: optionalNumber(0, false) },
    purchaseCosts: { taxStatus: 'single', manualPurchaseTax: optionalRaw(''), brokerPct: optionalNumber(0, false), lawyerPct: optionalNumber(0, false), mortgageFixedCost: optionalNumber(0, false), registryFixedCost: optionalNumber(0, false), manualRequiredCosts: optionalRaw(''), inspectionCost: 0, advisorCost: 0, renovationCost: 0, furnitureCost: 0, extraCosts: 0 },
    rentalIncome: { rentReceived: 4800, manualVacancy: optionalNumber(2, true), manualRentTax: optionalNumber(0, true) },
    residentialRent: { rentPaid: 7000 },
    moving: { moveCost: 25000, moveCount: optionalNumber(0, false) },
    investment: { monthlyInvestment: 0 }
  });
  const actual = calculateInvestmentPropertyScenario({ user, market, slot: 2, type: 'case3', name: 'case3-manual-override', monthlyTargetInvestment: 0, scenarioData });
  compare(actual, fixture.results, 'case3 manual override');
});
