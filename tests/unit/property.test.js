import { test } from 'node:test';
import { calculateProperty } from '../../js/components/property/property.js';
import { assertWithinTolerance } from '../helpers/tolerance.js';

test('calculateProperty: appreciation compounds annually, maintenance/selling fall back to percentages', () => {
  const r = calculateProperty({
    price: 2200000, years: 10, appreciation: 3, maintenancePct: 0.5,
    manualMaintenance: 0, hasManualMaintenance: false,
    sellingCostPct: 2, manualSelling: 0, hasManualSelling: false, endTaxes: 0
  });
  assertWithinTolerance(r.propertyFinal, 2956616.0345570687, 'propertyFinal');
  assertWithinTolerance(r.annualMaint, 11000, 'annualMaint');
  assertWithinTolerance(r.maintMonthly, 916.6666666666666, 'maintMonthly');
  assertWithinTolerance(r.selling, 59132.32069114137, 'selling');
});

test('calculateProperty: manual maintenance/selling overrides bypass the percentage fallback', () => {
  const r = calculateProperty({
    price: 2200000, years: 10, appreciation: 3, maintenancePct: 0.5,
    manualMaintenance: 20000, hasManualMaintenance: true,
    sellingCostPct: 2, manualSelling: 30000, hasManualSelling: true, endTaxes: 5000
  });
  assertWithinTolerance(r.annualMaint, 20000, 'annualMaint (manual)');
  assertWithinTolerance(r.maintMonthly, 20000 / 12, 'maintMonthly (manual)');
  assertWithinTolerance(r.selling, 35000, 'selling (manual + endTaxes)');
});
