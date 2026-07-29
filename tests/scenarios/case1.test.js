// ARCHITECTURE NOTE:
// Drives the real, unmodified calculateResidentialPurchaseScenario directly with
// hand-built ScenarioInput objects (case1 is already DOM-independent — see Stage 2
// finding) and compares the result against the golden baseline within the approved
// combined tolerance. Only fields returned by the pure scenario function are
// compared; warnings/calculatedFields (app.js-only) are excluded per
// tests/helpers/field-maps.js and covered by manual verification instead.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateResidentialPurchaseScenario } from '../../js/scenarios/residential-purchase.js';
import { optionalNumber, optionalRaw } from '../../js/contracts/scenario-data.js';
import { createUserInputs } from '../../js/contracts/user-inputs.js';
import { createMarketData } from '../../js/contracts/market-data.js';
import { createCase1ScenarioData } from '../../js/contracts/scenario-data.js';
import { loadGoldenBaseline } from '../helpers/fixture-loader.js';
import { assertWithinTolerance } from '../helpers/tolerance.js';
import { assertScenarioResult } from '../helpers/field-maps.js';
import { buildUserInputs, buildMarketData, buildCase1ScenarioData } from '../helpers/build-scenario-data.js';

const baseline = loadGoldenBaseline();

function compare(actual, expected, note) {
  assertScenarioResult('case1', actual, expected, { note });
  for (const key of Object.keys(expected)) {
    if (key === 'deficitReasons') {
      assert.deepEqual(actual.deficitReasons, expected.deficitReasons, `${note} deficitReasons`);
    } else if (Object.prototype.hasOwnProperty.call(actual, key) && typeof expected[key] === 'number') {
      assertWithinTolerance(actual[key], expected[key], `${note} ${key}`);
    }
  }
}

test('case1 (default happy path): matches the golden baseline exactly', () => {
  const fixture = baseline.cases.case1;
  const user = buildUserInputs(baseline.activeDefaults.userInputs);
  const market = buildMarketData(baseline.activeDefaults.marketDataActive);
  const scenarioData = buildCase1ScenarioData(fixture.inputs);
  const actual = calculateResidentialPurchaseScenario({ user, market, slot: fixture.slot, type: 'case1', name: fixture.name, monthlyTargetInvestment: fixture.inputs.monthlyInvestment, scenarioData });
  compare(actual, fixture.results, 'case1 default');
});

test('case1 manual override (financing.manualMortgage + manualPayment): matches riskMatrixFixtures', () => {
  const fixture = baseline.riskMatrixFixtures.case1_manual_override;
  const user = createUserInputs(fixture.userInputs);
  const market = createMarketData(baseline.activeDefaults.marketDataActive);
  const scenarioData = createCase1ScenarioData({
    property: { price: 2200000, plannedEquity: 700000, endTaxes: 0, manualMaintenance: optionalNumber(0, false), manualSelling: optionalNumber(0, false) },
    financing: { mortgageYears: 30, ltvLimit: 75, manualMortgage: optionalRaw('1200000'), manualPayment: optionalNumber(7000, true) },
    purchaseCosts: { taxStatus: 'single', manualPurchaseTax: optionalRaw(''), brokerPct: optionalNumber(0, false), lawyerPct: optionalNumber(0, false), mortgageFixedCost: optionalNumber(0, false), registryFixedCost: optionalNumber(0, false), manualRequiredCosts: optionalRaw(''), inspectionCost: 0, advisorCost: 0, renovationCost: 0, furnitureCost: 0, extraCosts: 0 },
    investment: { monthlyInvestment: 0 }
  });
  const actual = calculateResidentialPurchaseScenario({ user, market, slot: 1, type: 'case1', name: 'case1-manual-override', monthlyTargetInvestment: 0, scenarioData });
  compare(actual, fixture.results, 'case1 manual override');
});

test('case1 deficit (monthly account depletion): matches riskMatrixFixtures', () => {
  const fixture = baseline.riskMatrixFixtures.case1_deficit;
  const user = createUserInputs(fixture.userInputs);
  const market = createMarketData(baseline.activeDefaults.marketDataActive);
  const scenarioData = createCase1ScenarioData({
    property: { price: 1500000, plannedEquity: 375000, endTaxes: 0, manualMaintenance: optionalNumber(0, false), manualSelling: optionalNumber(0, false) },
    financing: { mortgageYears: 30, ltvLimit: 75, manualMortgage: optionalRaw(''), manualPayment: optionalNumber(0, false) },
    purchaseCosts: { taxStatus: 'single', manualPurchaseTax: optionalRaw(''), brokerPct: optionalNumber(0, false), lawyerPct: optionalNumber(0, false), mortgageFixedCost: optionalNumber(0, false), registryFixedCost: optionalNumber(0, false), manualRequiredCosts: optionalRaw(''), inspectionCost: 0, advisorCost: 0, renovationCost: 0, furnitureCost: 0, extraCosts: 0 },
    investment: { monthlyInvestment: 0 }
  });
  const actual = calculateResidentialPurchaseScenario({ user, market, slot: 1, type: 'case1', name: 'case1-deficit', monthlyTargetInvestment: 0, scenarioData });
  compare(actual, fixture.results, 'case1 deficit');
});

test('case1 empty-vs-zero brokerPct: empty falls back to market rate, explicit zero cancels it', () => {
  const fixture = baseline.riskMatrixFixtures.case1_emptyzero_brokerPct;
  const user = createUserInputs(fixture.userInputs);
  const market = createMarketData(baseline.activeDefaults.marketDataActive);
  function build(brokerProvided) {
    return createCase1ScenarioData({
      property: { price: 2200000, plannedEquity: 700000, endTaxes: 0, manualMaintenance: optionalNumber(0, false), manualSelling: optionalNumber(0, false) },
      financing: { mortgageYears: 30, ltvLimit: 75, manualMortgage: optionalRaw(''), manualPayment: optionalNumber(0, false) },
      purchaseCosts: { taxStatus: 'single', manualPurchaseTax: optionalRaw(''), brokerPct: optionalNumber(0, brokerProvided), lawyerPct: optionalNumber(0, false), mortgageFixedCost: optionalNumber(0, false), registryFixedCost: optionalNumber(0, false), manualRequiredCosts: optionalRaw(''), inspectionCost: 0, advisorCost: 0, renovationCost: 0, furnitureCost: 0, extraCosts: 0 },
      investment: { monthlyInvestment: 0 }
    });
  }
  const emptyActual = calculateResidentialPurchaseScenario({ user, market, slot: 1, type: 'case1', name: 'x', monthlyTargetInvestment: 0, scenarioData: build(false) });
  const zeroActual = calculateResidentialPurchaseScenario({ user, market, slot: 1, type: 'case1', name: 'x', monthlyTargetInvestment: 0, scenarioData: build(true) });
  assertWithinTolerance(emptyActual.entryCosts, fixture.brokerPctEmpty_provided_false.entryCosts, 'brokerPct empty entryCosts');
  assertWithinTolerance(emptyActual.netWorth, fixture.brokerPctEmpty_provided_false.netWorth, 'brokerPct empty netWorth');
  assertWithinTolerance(emptyActual.investmentNet, fixture.brokerPctEmpty_provided_false.investmentNet, 'brokerPct empty investmentNet');
  assertWithinTolerance(zeroActual.entryCosts, fixture.brokerPctZero_provided_true_value_0.entryCosts, 'brokerPct zero entryCosts');
  assertWithinTolerance(zeroActual.netWorth, fixture.brokerPctZero_provided_true_value_0.netWorth, 'brokerPct zero netWorth');
  assertWithinTolerance(zeroActual.investmentNet, fixture.brokerPctZero_provided_true_value_0.investmentNet, 'brokerPct zero investmentNet');
  assertWithinTolerance(emptyActual.entryCosts - zeroActual.entryCosts, fixture.entryCostsDiff, 'entryCostsDiff');
});

test('case1 empty-vs-zero manualMortgage: raw "" falls back to the funding plan, raw "0" forces zero financing', () => {
  const fixture = baseline.riskMatrixFixtures.case1_emptyzero_manualMortgage;
  const user = createUserInputs(fixture.userInputs);
  const market = createMarketData(baseline.activeDefaults.marketDataActive);
  function build(rawValue) {
    return createCase1ScenarioData({
      property: { price: 2200000, plannedEquity: 700000, endTaxes: 0, manualMaintenance: optionalNumber(0, false), manualSelling: optionalNumber(0, false) },
      financing: { mortgageYears: 30, ltvLimit: 75, manualMortgage: optionalRaw(rawValue), manualPayment: optionalNumber(0, false) },
      purchaseCosts: { taxStatus: 'single', manualPurchaseTax: optionalRaw(''), brokerPct: optionalNumber(0, false), lawyerPct: optionalNumber(0, false), mortgageFixedCost: optionalNumber(0, false), registryFixedCost: optionalNumber(0, false), manualRequiredCosts: optionalRaw(''), inspectionCost: 0, advisorCost: 0, renovationCost: 0, furnitureCost: 0, extraCosts: 0 },
      investment: { monthlyInvestment: 0 }
    });
  }
  const emptyActual = calculateResidentialPurchaseScenario({ user, market, slot: 1, type: 'case1', name: 'x', monthlyTargetInvestment: 0, scenarioData: build('') });
  const zeroActual = calculateResidentialPurchaseScenario({ user, market, slot: 1, type: 'case1', name: 'x', monthlyTargetInvestment: 0, scenarioData: build('0') });
  assertWithinTolerance(emptyActual.netWorth, fixture.manualMortgageEmpty_raw_empty_string.netWorth, 'manualMortgage empty netWorth');
  assertWithinTolerance(emptyActual.mortgageBalance, fixture.manualMortgageEmpty_raw_empty_string.mortgageBalance, 'manualMortgage empty mortgageBalance');
  assertWithinTolerance(emptyActual.deficit, fixture.manualMortgageEmpty_raw_empty_string.deficit, 'manualMortgage empty deficit');
  assertWithinTolerance(zeroActual.netWorth, fixture.manualMortgageZero_raw_string_0.netWorth, 'manualMortgage zero netWorth');
  assertWithinTolerance(zeroActual.mortgageBalance, fixture.manualMortgageZero_raw_string_0.mortgageBalance, 'manualMortgage zero mortgageBalance');
  assertWithinTolerance(zeroActual.deficit, fixture.manualMortgageZero_raw_string_0.deficit, 'manualMortgage zero deficit');
  assert.deepEqual(zeroActual.deficitReasons, fixture.manualMortgageZero_raw_string_0.deficitReasons, 'manualMortgage zero deficitReasons');
});
