import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pmt, loanBalance, mortgageStats } from '../../js/components/mortgage.js';
import { assertWithinTolerance } from '../helpers/tolerance.js';

test('pmt: standard amortization payment for a 30-year mortgage at 5.2%', () => {
  assertWithinTolerance(pmt(1200000, 5.2, 30), 6589.330571789457, 'pmt');
});

test('pmt: zero interest rate divides principal evenly across months', () => {
  assertWithinTolerance(pmt(500000, 0, 10), 4166.666666666667, 'pmt (zero rate)');
});

test('pmt: zero or negative principal/years returns 0', () => {
  assert.equal(pmt(0, 5.2, 30), 0);
  assert.equal(pmt(1000000, 5.2, 0), 0);
});

test('loanBalance: remaining balance after 120 months of a manually-set payment', () => {
  assertWithinTolerance(loanBalance(1200000, 5.2, 7000, 120), 917480.6885176033, 'loanBalance');
});

test('mortgageStats: manualPayment above the calculated payment pays down principal faster', () => {
  const r = mortgageStats(1200000, 5.2, 30, 120, 0, 7000);
  assertWithinTolerance(r.term, 360, 'term');
  assertWithinTolerance(r.calc, 6589.330571789457, 'calc');
  assertWithinTolerance(r.pay, 7000, 'pay (manual override used)');
  assertWithinTolerance(r.monthsPaid, 120, 'monthsPaid');
  assertWithinTolerance(r.balance, 917480.6885176033, 'balance');
  assertWithinTolerance(r.totalPaid, 840000, 'totalPaid');
  assertWithinTolerance(r.principalRepaid, 282519.3114823967, 'principalRepaid');
  assertWithinTolerance(r.interestPaid, 557480.6885176033, 'interestPaid');
});

test('mortgageStats: manualPayment of 0 falls back to the calculated (Spitzer) payment', () => {
  const r = mortgageStats(1200000, 5.2, 30, 120, 0, 0);
  assertWithinTolerance(r.pay, r.calc, 'pay falls back to calc');
  assertWithinTolerance(r.balance, 981937.3796869988, 'balance');
  assertWithinTolerance(r.totalPaid, 790719.6686147349, 'totalPaid');
});
