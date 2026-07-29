// ARCHITECTURE NOTE:
// Loads tests/fixtures/v22-regression-baseline.json read-only.
// Path is resolved relative to this module's own location via import.meta.url,
// never via process.cwd(), so `npm test` behaves identically regardless of the
// directory it is invoked from. This module must never write to the fixture file.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const FIXTURE_PATH = fileURLToPath(new URL('../fixtures/v22-regression-baseline.json', import.meta.url));

export function loadGoldenBaseline() {
  const raw = readFileSync(FIXTURE_PATH, 'utf8');
  return JSON.parse(raw);
}

export { FIXTURE_PATH };
