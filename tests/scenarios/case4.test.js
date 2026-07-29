// ARCHITECTURE NOTE:
// Drives the real, unmodified calculateRentAndInvestScenario directly (case4 is
// already DOM-independent, though it still reads scenarioInput.globals — a
// documented Stage 2 finding, not something this test needs to work around since
// `globals` is just Object.assign(user, market), reproduced below).

import { test } from 'node:test';
import { calculateRentAndInvestScenario } from '../../js/scenarios/rent-and-invest.js';
import { loadGoldenBaseline } from '../helpers/fixture-loader.js';
import { assertWithinTolerance } from '../helpers/tolerance.js';
import { assertScenarioResult } from '../helpers/field-maps.js';
import { buildUserInputs, buildMarketData, buildCase4ScenarioData } from '../helpers/build-scenario-data.js';
import assert from 'node:assert/strict';

const baseline = loadGoldenBaseline();

function compare(actual, expected, note) {
  assertScenarioResult('case4', actual, expected, { note });
  for (const key of Object.keys(expected)) {
    if (key === 'deficitReasons') {
      assert.deepEqual(actual.deficitReasons, expected.deficitReasons, `${note} deficitReasons`);
    } else if (Object.prototype.hasOwnProperty.call(actual, key) && typeof expected[key] === 'number') {
      assertWithinTolerance(actual[key], expected[key], `${note} ${key}`);
    }
  }
}

test('case4 (default happy path): matches the golden baseline exactly', () => {
  const fixture = baseline.cases.case4;
  const user = buildUserInputs(baseline.activeDefaults.userInputs);
  const market = buildMarketData(baseline.activeDefaults.marketDataActive);
  const scenarioData = buildCase4ScenarioData(fixture.inputs);
  const globals = Object.assign({}, user, market);
  const actual = calculateRentAndInvestScenario({ user, market, slot: fixture.slot, type: 'case4', name: fixture.name, monthlyTargetInvestment: fixture.inputs.monthlyInvestment, scenarioData, globals });
  compare(actual, fixture.results, 'case4 default');
});
