import { test } from 'node:test';
import assert from 'node:assert/strict';
import { financePlan } from '../../js/components/financing/finance-plan.js';
import { assertWithinTolerance } from '../helpers/tolerance.js';

// Reference values captured from the real, unmodified function (Stage 3, current
// unmigrated code). This locks current behavior as the regression baseline.

test('financePlan: empty manualMortgage falls back to price minus plannedEquity, capped at bankMax', () => {
  const r = financePlan(2200000, 700000, 75, '', { equityAvailable: 1000000 });
  assertWithinTolerance(r.bankMax, 1650000, 'bankMax');
  assertWithinTolerance(r.desired, 1500000, 'desired');
  assertWithinTolerance(r.mortgage, 1500000, 'mortgage');
  assertWithinTolerance(r.equityNeeded, 700000, 'equityNeeded');
  assertWithinTolerance(r.actualEquityUsed, 700000, 'actualEquityUsed');
  assertWithinTolerance(r.fundingGap, 0, 'fundingGap');
  assert.equal(r.status, 'תקין מול מגבלת הבנק');
});

test('financePlan: manualMortgage raw override sets desired directly, ignoring plannedEquity', () => {
  const r = financePlan(2200000, 700000, 75, '1200000', { equityAvailable: 1100000 });
  assertWithinTolerance(r.desired, 1200000, 'desired');
  assertWithinTolerance(r.mortgage, 1200000, 'mortgage');
  assertWithinTolerance(r.equityNeeded, 1000000, 'equityNeeded');
  assertWithinTolerance(r.fundingGap, 0, 'fundingGap');
  assertWithinTolerance(r.plannedGap, 300000, 'plannedGap');
});

test('financePlan: desired above bankMax is capped and flagged in status', () => {
  const r = financePlan(2200000, 700000, 75, '2000000', { equityAvailable: 1100000 });
  assertWithinTolerance(r.desired, 2000000, 'desired');
  assertWithinTolerance(r.mortgage, 1650000, 'mortgage (capped at bankMax)');
  assertWithinTolerance(r.equityNeeded, 550000, 'equityNeeded');
  assert.equal(r.status, 'המשכנתה הנדרשת גבוהה ממגבלת הבנק');
});

test('financePlan: insufficient equityAvailable produces a positive fundingGap', () => {
  const r = financePlan(1500000, 375000, 75, '', { equityAvailable: 200000 });
  assertWithinTolerance(r.bankMax, 1125000, 'bankMax');
  assertWithinTolerance(r.mortgage, 1125000, 'mortgage');
  assertWithinTolerance(r.equityNeeded, 375000, 'equityNeeded');
  assertWithinTolerance(r.actualEquityUsed, 200000, 'actualEquityUsed');
  assertWithinTolerance(r.fundingGap, 175000, 'fundingGap');
});
