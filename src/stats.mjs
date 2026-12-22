// Statistics the court uses to tell a flaky test from a broken one, and a real fix from luck.

const lnFactorialCache = [0];

function lnFactorial(n) {
  for (let i = lnFactorialCache.length; i <= n; i += 1) {
    lnFactorialCache[i] = lnFactorialCache[i - 1] + Math.log(i);
  }
  return lnFactorialCache[n];
}

function lnChoose(n, k) {
  return lnFactorial(n) - lnFactorial(k) - lnFactorial(n - k);
}

/**
 * Wilson score interval for a failure rate: failures out of runs, at about 95% confidence.
 * Returns { rate, low, high }, each between 0 and 1.
 */
export function wilson(failures, runs, z = 1.96) {
  if (runs === 0) return { rate: 0, low: 0, high: 1 };
  const p = failures / runs;
  const z2 = z * z;
  const denominator = 1 + z2 / runs;
  const centre = (p + z2 / (2 * runs)) / denominator;
  const margin = (z * Math.sqrt((p * (1 - p)) / runs + z2 / (4 * runs * runs))) / denominator;
  return { rate: p, low: Math.max(0, centre - margin), high: Math.min(1, centre + margin) };
}

/**
 * One-sided Fisher exact test: how likely is it to see this few failures after the fix if the fix
 * changed nothing? Small values mean the fix really lowered the failure rate.
 */
export function fisherImprovement(before, after) {
  const failTotal = before.failures + after.failures;
  const total = before.runs + after.runs;
  if (failTotal === 0) return 1;
  const lnDenominator = lnChoose(total, failTotal);
  let p = 0;
  const lowest = Math.max(0, failTotal - before.runs);
  for (let k = lowest; k <= Math.min(after.failures, after.runs); k += 1) {
    p += Math.exp(lnChoose(after.runs, k) + lnChoose(before.runs, failTotal - k) - lnDenominator);
  }
  return Math.min(1, p);
}

/**
 * Runs needed before "never failed" means the failure rate is below `rate` with the given
 * confidence (rule of three, generalised).
 */
export function runsToClear(rate, confidence = 0.95) {
  return Math.ceil(Math.log(1 - confidence) / Math.log(1 - rate));
}

/**
 * Sort tests by what the evidence says.
 * - flaky: failed sometimes and passed sometimes
 * - broken: failed every time it ran
 * - steady: never failed
 */
export function classify(outcome) {
  const { passes, failures } = outcome;
  if (failures === 0) return "steady";
  if (passes === 0) return "broken";
  return "flaky";
}
