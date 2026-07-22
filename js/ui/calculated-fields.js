// ARCHITECTURE NOTE:
// This module maps ScenarioResult presentation data to the existing DOM.
// It must not calculate business values.
// ScenarioResult is the source of truth.
// Display formatting and field IDs belong to the UI layer.
// Future UI replacements may consume the same result without these DOM fields.
//
// Omitted / inapplicable calculatedFields keys are not written (same as prior
// setCalc behaviour: only fields present for that scenario are updated).

import { el, setInput } from '../core/dom.js';

export function setCalc(slot, field, val) {
  setInput(`alt${slot}_${field}_calc`, val);
}

export function setWarn(slot, msgs) {
  const box = el(`slot${slot}Warnings`);
  if (!box) return;
  if (!msgs || !msgs.length) {
    box.style.display = 'none';
    box.innerHTML = '';
    return;
  }
  box.style.display = 'block';
  box.innerHTML = msgs.map(m => `<div>${m}</div>`).join('');
}

/**
 * Writes ScenarioResult.calculatedFields to existing read-only *_calc inputs.
 * Only keys present on calculatedFields are written; omitted keys are left alone.
 */
export function applyScenarioCalculatedFields(result) {
  if (!result || result.slot == null) return;
  const fields = result.calculatedFields;
  if (!fields) return;
  const slot = result.slot;
  for (const key of Object.keys(fields)) {
    const val = fields[key];
    if (val === undefined || val === null) continue;
    setCalc(slot, key, val);
  }
}

/**
 * Renders ScenarioResult.warnings into the slot warning container.
 * Preserves text, order, HTML, and visibility behaviour via setWarn.
 */
export function applyScenarioWarnings(result) {
  if (!result || result.slot == null) return;
  setWarn(result.slot, result.warnings || []);
}

/** Applies calculated fields and warnings from one ScenarioResult. */
export function applyScenarioPresentation(result) {
  applyScenarioCalculatedFields(result);
  applyScenarioWarnings(result);
}
