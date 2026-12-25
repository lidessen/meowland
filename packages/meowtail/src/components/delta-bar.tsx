import { h, type Context, type Props } from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";

export interface DeltaBarProps extends Props {
  /** Signed change. Null marks a missing value. */
  value: MaybeSignal<number | null>;
  /** Shared, finite, nonnegative absolute limit for the group. */
  maxAbs: MaybeSignal<number>;
  /** Formats the unsigned magnitude. DeltaBar adds the sign. Fixed for the mount. */
  formatValue?: (magnitude: number) => string;
  /** Text for a missing value. Defaults to "No value". */
  missingLabel?: MaybeSignal<string>;
  /** Text for a non-finite value or invalid limit. Defaults to "Invalid value". */
  invalidLabel?: MaybeSignal<string>;
}

const labels = { missing: "No value", invalid: "Invalid value" };

function resolveDelta(value: number | null, maxAbs: number) {
  if (value === null) return { status: "missing", width: 0 } as const;
  if (!Number.isFinite(value) || !Number.isFinite(maxAbs) || maxAbs < 0) {
    return { status: "invalid", width: 0 } as const;
  }

  const magnitude = Math.abs(value);
  const overflow = magnitude > maxAbs;
  return {
    status: overflow ? "overflow" : value === 0 ? "zero" : "value",
    sign: value < 0 ? "−" : value > 0 ? "+" : "",
    magnitude,
    width: overflow ? 50 : magnitude === 0 ? 0 : (magnitude / maxAbs) * 50,
  } as const;
}

/** Compares a signed value against a shared zero-centered scale. */
export function DeltaBar(
  { value, maxAbs, formatValue = String, missingLabel, invalidLabel, ref, ...props }: DeltaBarProps,
  context: Context<typeof DeltaBar>,
) {
  const delta = derived(() => resolveDelta(unwrap(value), unwrap(maxAbs)));
  const text = derived(() => {
    const current = delta.value;
    if (current.status === "missing") return unwrap(missingLabel) ?? labels.missing;
    if (current.status === "invalid") return unwrap(invalidLabel) ?? labels.invalid;
    return current.sign + formatValue(current.magnitude);
  });

  return (
    <span
      role="group"
      {...props}
      data-delta-status={derived(() => delta.value.status)}
      ref={[context.parts.root, ref]}
    >
      <span>
        <span aria-hidden="true" ref={context.parts.track}>
          <span
            data-negative={derived(() => "sign" in delta.value && delta.value.sign === "−")}
            style={derived(() => `--delta-bar-width: ${delta.value.width}%`)}
            ref={context.parts.fill}
          />
        </span>
        <bdi ref={context.parts.value}>{text}</bdi>
      </span>
    </span>
  );
}

DeltaBar.meta = { name: "delta-bar", parts: ["root", "track", "fill", "value"] } as const;
