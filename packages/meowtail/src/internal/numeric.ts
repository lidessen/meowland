/** Round to the closest step inside the range without producing floating-point tails. */
export function normalizeNumeric(
  value: number,
  min: number | undefined,
  max: number | undefined,
  step: number | "any",
  fallback: number,
  stepBase = 0,
) {
  if (!Number.isFinite(value)) return Number.isFinite(fallback) ? fallback : 0;
  const lower = min !== undefined && Number.isFinite(min) ? min : -Infinity;
  const upper = max !== undefined && Number.isFinite(max) ? Math.max(lower, max) : Infinity;
  const clamped = Math.max(lower, Math.min(upper, value));
  if (step === "any") return clamped;
  if (!Number.isFinite(step) || step <= 0) step = 1;
  const origin = Number.isFinite(lower) ? lower : Number.isFinite(stepBase) ? stepBase : 0;
  const lo = Number.isFinite(lower) ? Math.ceil((lower - origin) / step - 1e-12) : -Infinity;
  const hi = Number.isFinite(upper) ? Math.floor((upper - origin) / step + 1e-12) : Infinity;
  const index = Math.max(lo, Math.min(hi, Math.round((clamped - origin) / step)));
  return Number((origin + index * step).toPrecision(15));
}
