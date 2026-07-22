// ARCHITECTURE NOTE:
// Assumption Manager sits between risk-profile selection and MarketData.
// Pipeline: Risk Profile Selection → Assumption Manager → MarketData → Scenario Engine.
// The engine receives only MarketData and must not know the assumption source.
// Today active values are still mirrored into DOM `*_used` fields so Version 22 UI/storage stay identical.
// Future sources (agent, API, database) should resolve into the same MarketData shape without engine changes.

import { getInput, setInput, el } from '../core/dom.js';
import { assumptionDefs, readMarketData } from '../inputs/market-data.js';
import { getProfiles } from '../storage/assumption-profiles.js';

export function resolveProfileValue(def, scenario) {
  const c = def[2], b = def[3], o = def[4];
  if (scenario === 'conservative') return c;
  if (scenario === 'base') return b;
  if (scenario === 'optimistic') return o;
  if (scenario === 'average') return (c + b + o) / 3;
  return getInput(def[0] + '_used');
}

export function applyRiskProfile(scenario) {
  if (scenario === 'manual') return;
  if (scenario && scenario.startsWith('profile:')) {
    const name = scenario.slice(8);
    const profile = getProfiles()[name];
    if (profile) {
      for (const def of assumptionDefs) {
        if (profile[def[0]] !== undefined) setInput(def[0] + '_used', profile[def[0]]);
      }
    }
    return;
  }
  for (const def of assumptionDefs) {
    setInput(def[0] + '_used', resolveProfileValue(def, scenario));
  }
}

export function applySelectedRiskProfileFromDom() {
  const sc = el('scenarioSelect').value;
  applyRiskProfile(sc);
  return sc;
}

// Materializes MarketData from the currently active `*_used` fields (single DOM read path via inputs layer).
export function buildMarketDataFromActiveDom() {
  return readMarketData();
}
