import { test } from 'node:test';
import assert from 'node:assert/strict';
import { simulateInvestment } from '../../js/components/cashflow/investment-simulation.js';
import {
  createInvestmentAccount,
  depositToInvestmentAccount,
  withdrawFromInvestmentAccount,
  growInvestmentAccount,
  finalizeInvestmentAccount
} from '../../js/components/investment/investment-account.js';
import { assertWithinTolerance } from '../helpers/tolerance.js';

test('investment-account: a withdrawal larger than the balance depletes the account and records a deficit reason', () => {
  const acc = createInvestmentAccount(100000);
  depositToInvestmentAccount(acc, 5000);
  growInvestmentAccount(acc, 0.005);
  withdrawFromInvestmentAccount(acc, 200000, 'test-deficit');
  const r = finalizeInvestmentAccount(acc, 25);
  assertWithinTolerance(r.gross, 0, 'gross (fully depleted)');
  assertWithinTolerance(r.net, 0, 'net');
  assertWithinTolerance(r.tax, 0, 'tax');
  assertWithinTolerance(r.deficit, 94475.00000000001, 'deficit');
  assert.deepEqual(r.deficitReasons, { 'test-deficit': 94475.00000000001 });
  assertWithinTolerance(r.monthlyDeposits, 5000, 'monthlyDeposits');
});

test('investment-account: a negative initial balance is recorded as an immediate deficit reason', () => {
  const acc = createInvestmentAccount(-50000);
  assertWithinTolerance(acc.deficit, 50000, 'deficit');
  assert.deepEqual(acc.deficitReasons, { 'חסר הון עצמי בתחילת הדרך': 50000 });
});

test('simulateInvestment: entry event withdrawal followed by monthly surplus deposits, no deficit', () => {
  const r = simulateInvestment({
    initial: 100000,
    months: 12,
    monthlyRate: 0.004867550565343048,
    capitalTaxPct: 25,
    monthlyHousingBudget: 8000,
    freeMonthlyCash: 0,
    monthlyHousingFn: () => 7000,
    monthlyTargetInvestment: 0,
    events: [{ month: 0, amount: 20000, reason: 'entry' }]
  });
  assertWithinTolerance(r.gross, 97186.52834203719, 'gross');
  assertWithinTolerance(r.net, 95889.89625652789, 'net');
  assertWithinTolerance(r.tax, 1296.6320855092963, 'tax');
  assertWithinTolerance(r.gain, 5186.528342037185, 'gain');
  assertWithinTolerance(r.basis, 92000, 'basis');
  assertWithinTolerance(r.deficit, 0, 'deficit');
  assert.deepEqual(r.deficitReasons, {});
  assertWithinTolerance(r.monthlyDeposits, 12000, 'monthlyDeposits');
  assertWithinTolerance(r.monthsOver, 0, 'monthsOver');
  assertWithinTolerance(r.totalHousing, 84000, 'totalHousing');
  assertWithinTolerance(r.totalHousingSurplus, 12000, 'totalHousingSurplus');
  assertWithinTolerance(r.totalNetMonthlyToInvest, 12000, 'totalNetMonthlyToInvest');
});

test('simulateInvestment: housing cost above budget every month produces monthsOver/maxMonthlyOver/totalMonthlyOver', () => {
  const r = simulateInvestment({
    initial: 0,
    months: 3,
    monthlyRate: 0,
    capitalTaxPct: 25,
    monthlyHousingBudget: 1000,
    freeMonthlyCash: 0,
    monthlyHousingFn: () => 1500,
    monthlyTargetInvestment: 0,
    events: []
  });
  assertWithinTolerance(r.monthsOver, 3, 'monthsOver');
  assertWithinTolerance(r.maxMonthlyOver, 500, 'maxMonthlyOver');
  assertWithinTolerance(r.totalMonthlyOver, 1500, 'totalMonthlyOver');
  assertWithinTolerance(r.deficit, 1500, 'deficit (withdrawn from an empty account)');
});
