import { warnWithoutName } from "../internal/accessible-name";
import { h, type Child, type Props, type Context } from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";

import { partAttributes } from "../internal/part-attributes";
import { progressOptions } from "./progress.options";
export { progressOptions } from "./progress.options";

export interface ProgressProps extends Props, ThemedProps<typeof progressOptions> {
  /** Accessible name. Spinner remains the wait with no known amount. */
  "aria-label": MaybeSignal<string>;
  label?: never;
  /** Omit for an indeterminate bar. Finite values are handed to the native progress element. */
  value?: MaybeSignal<number | undefined>;
  max?: MaybeSignal<number>;
  /** What a ring shows in its middle, such as "42%". Ignored by the bar. */
  children?: Child;
  className?: Props["className"];
}

function normalizeProgress(rawValue: number | undefined, rawMax: number) {
  const validMax = typeof rawMax === "number" && Number.isFinite(rawMax) && rawMax > 0;
  const safeMax = validMax ? rawMax : 1;
  if (rawValue === undefined || typeof rawValue !== "number" || !Number.isFinite(rawValue)) {
    return { value: undefined, max: safeMax, share: 0 };
  }
  if (!validMax) {
    return { value: 0, max: 1, share: 0 };
  }
  const safeValue = Math.min(safeMax, Math.max(0, rawValue));
  return { value: safeValue, max: safeMax, share: safeValue / safeMax };
}

/** Native progress: a known amount, or an indeterminate bar when value is omitted. */
export function Progress(
  { value, max = 1, className, children, shape: _shape, tone: _tone, ref, ...props }: ProgressProps,
  context: Context<typeof Progress>,
) {
  // Normalize once so the native bar and the ring agree on clamping and invalid values.
  const state = derived(() => normalizeProgress(unwrap(value), unwrap(max)));
  warnWithoutName("Progress", props);
  const attributes = partAttributes([context.parts.root, ref], props);
  return (
    <div
      {...attributes}
      className={className}
      style={derived(() => `--progress-share: ${state.value.share}`)}
      ref={[context.parts.root, ref]}
    >
      <progress
        {...props}
        value={derived(() => state.value.value)}
        max={derived(() => state.value.max)}
        ref={context.parts.bar}
      />
      {children !== undefined ? (
        <span aria-hidden="true" ref={context.parts.center}>
          {children}
        </span>
      ) : null}
    </div>
  );
}
Progress.meta = {
  name: "progress",
  parts: ["root", "bar", "center"],
  style: defineStyleProps(progressOptions, { defaults: { shape: "bar", tone: "accent" } }),
} as const;
