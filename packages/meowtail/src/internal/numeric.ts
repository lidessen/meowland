function decimal(value: number) {
  const [coefficient, power = "0"] = value.toString().split("e");
  const [whole, fraction = ""] = coefficient!.split(".");
  return { integer: BigInt(whole + fraction), exponent: Number(power) - fraction.length };
}

/** Round to the closest decimal step inside the range. Ties round toward the higher value. */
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

  const amount = decimal(clamped);
  const base = decimal(origin);
  const stride = decimal(step);
  const ceiling = Number.isFinite(upper) ? decimal(upper) : undefined;
  const exponent = Math.min(
    amount.exponent,
    base.exponent,
    stride.exponent,
    ceiling?.exponent ?? Infinity,
  );
  const units = (value: ReturnType<typeof decimal>) =>
    value.integer * 10n ** BigInt(value.exponent - exponent);
  const current = units(amount);
  const increment = units(stride);
  const offset = (current - units(base)) % increment;
  const distanceFromPrevious = offset < 0n ? offset + increment : offset;
  const previous = current - distanceFromPrevious;
  const next = previous + increment;
  const nextAllowed = ceiling === undefined || next <= units(ceiling);
  const preferNext = nextAllowed && distanceFromPrevious * 2n >= increment;
  const fromUnits = (value: bigint) => Number(`${value}e${exponent}`);
  let result = fromUnits(preferNext ? next : previous);
  // At the finite limits of Number, the nearest decimal step can overflow.
  if (!Number.isFinite(result) && nextAllowed) result = fromUnits(preferNext ? previous : next);
  return Number.isFinite(result) ? result : clamped;
}
