import { warnWithoutName } from "../internal/accessible-name";
import { h, type Child, type Props, type Context } from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";

import { progressOptions } from "./progress.options";
export { progressOptions } from "./progress.options";

export interface ProgressProps extends Props, ThemedProps<typeof progressOptions> {
  /** Accessible name. Spinner remains the wait with no known amount. */
  "aria-label": MaybeSignal<string>;
  label?: never;
  /** Omit for an indeterminate bar. Finite values are handed to the native progress element. */
  value?: MaybeSignal<number>;
  max?: MaybeSignal<number>;
  /** What a ring shows in its middle, such as "42%". Ignored by the bar. */
  children?: Child;
  className?: Props["className"];
}

/** Native progress: a known amount, or an indeterminate bar when value is omitted. */
export function Progress(
  { value, max = 1, className, children, ref, ...props }: ProgressProps,
  context: Context<typeof Progress>,
) {
  // The ring paints from this share; the bar keeps the native element's own rendering.
  const share = derived(() => {
    const current = unwrap(value);
    const total = unwrap(max);
    if (current === undefined || !Number.isFinite(current) || !(total > 0)) return "0";
    return String(Math.min(1, Math.max(0, current / total)));
  });
  warnWithoutName("Progress", props);
  return (
    <div
      className={className}
      style={derived(() => `--progress-share: ${share.value}`)}
      ref={[context.parts.root, ref]}
    >
      <progress
        {...props}
        {...(value === undefined ? {} : { value })}
        max={max}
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
