// ARCHITECTURE NOTE:
// Implements the combined absolute+relative numeric tolerance policy from
// docs/calculator/11-stage-refactor-plan.md ("Numeric tolerance policy"):
//   |actual - expected| <= absoluteTolerance + relativeTolerance * max(|actual|, |expected|)
// with absoluteTolerance = 0.01 (1 agora) and relativeTolerance = 1e-9.
// This is the single definition of numeric tolerance for the whole suite — do not
// redefine or loosen this logic in individual test files.
//
// NaN/non-finite values are always rejected (never silently treated as "close enough"),
// unless a test explicitly opts in via allowNonFinite, which none currently do.

const DEFAULT_ABSOLUTE_TOLERANCE = 0.01;
const DEFAULT_RELATIVE_TOLERANCE = 1e-9;

export function withinTolerance(actual, expected, {
  absoluteTolerance = DEFAULT_ABSOLUTE_TOLERANCE,
  relativeTolerance = DEFAULT_RELATIVE_TOLERANCE,
  allowNonFinite = false
} = {}) {
  if (!allowNonFinite && (!Number.isFinite(actual) || !Number.isFinite(expected))) {
    throw new Error(`withinTolerance: expected finite numbers, got actual=${actual}, expected=${expected}`);
  }
  return Math.abs(actual - expected) <= absoluteTolerance + relativeTolerance * Math.max(Math.abs(actual), Math.abs(expected));
}

export function assertWithinTolerance(actual, expected, message, options) {
  if (!withinTolerance(actual, expected, options)) {
    throw new Error(`${message || 'numeric comparison'}: actual=${actual} expected=${expected} exceeds combined tolerance (absolute=${(options && options.absoluteTolerance) ?? DEFAULT_ABSOLUTE_TOLERANCE}, relative=${(options && options.relativeTolerance) ?? DEFAULT_RELATIVE_TOLERANCE})`);
  }
}
