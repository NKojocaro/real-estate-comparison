import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avgGrowing, oneTimeEventsFromMoving, defaultMoves } from '../../js/components/rent/rent-utils.js';
import { calculateRentPaid } from '../../js/components/rent/rent-paid.js';
import { calculateRentalIncome } from '../../js/components/rent/rental-income.js';
import { assertWithinTolerance } from '../helpers/tolerance.js';

const MONTHLY_RENT_GROWTH = 0.0024662697723036864; // derived from rentGrowth=3% via createMarketData, same as production

test('avgGrowing: average of a monthly-compounding growing series over 120 months', () => {
  assertWithinTolerance(avgGrowing(7000, MONTHLY_RENT_GROWTH, 120), 8134.466480662145, 'avgGrowing');
});

test('avgGrowing: zero growth returns the base value unchanged; zero months returns 0', () => {
  assertWithinTolerance(avgGrowing(7000, 0, 120), 7000, 'avgGrowing (zero growth)');
  assertWithinTolerance(avgGrowing(7000, MONTHLY_RENT_GROWTH, 0), 0, 'avgGrowing (zero months)');
});

test('defaultMoves: scales with years at 2 moves per 10 years', () => {
  assert.equal(defaultMoves(10), 2);
  assert.equal(defaultMoves(5), 1);
  assert.equal(defaultMoves(0), 0);
});

test('oneTimeEventsFromMoving: spreads moveCount events evenly across the horizon, plus one extra-costs event at month 0', () => {
  const events = oneTimeEventsFromMoving(25000, 2, 120, 1000);
  assert.deepEqual(events, [
    { month: 0, amount: 1000, reason: 'עלויות נוספות' },
    { month: 0, amount: 25000, reason: 'עלויות מעבר' },
    { month: 119, amount: 25000, reason: 'עלויות מעבר' }
  ]);
});

test('calculateRentPaid: average monthly rent over a growing series matches avgGrowing', () => {
  const r = calculateRentPaid({ initialRent: 7000, monthlyRentGrowth: MONTHLY_RENT_GROWTH, months: 120 });
  assertWithinTolerance(r.averageMonthlyRent, 8134.466480662145, 'averageMonthlyRent');
  assertWithinTolerance(r.monthlyRentAt(0), 7000, 'monthlyRentAt(0)');
});

test('calculateRentalIncome: vacancy and rent-tax percentages reduce gross rent to net', () => {
  const r = calculateRentalIncome({ initialGrossRent: 4800, monthlyRentGrowth: MONTHLY_RENT_GROWTH, vacancyMonthsPerYear: 0.5, rentTaxPct: 10, months: 120 });
  assertWithinTolerance(r.averageGrossRent, 5577.919872454038, 'averageGrossRent');
  assertWithinTolerance(r.averageNetRent, 4810.955889991608, 'averageNetRent');
});
