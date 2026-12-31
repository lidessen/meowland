import { h, type Props, type Context } from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { partAttributes } from "../internal/part-attributes";
import { statusDotOptions } from "./status-dot.options";
export { statusDotOptions } from "./status-dot.options";

/** A host-supplied work fact; returned does not imply confirmed completion. */
export type WorkStatus =
  | "queued"
  | "running"
  | "waiting"
  | "success"
  | "returned"
  | "warning"
  | "error"
  | "canceled"
  | "idle"
  | "unknown";

export interface StatusDotProps extends Props, ThemedProps<typeof statusDotOptions> {
  /** A Signal keeps the status live after mount. */
  status?: MaybeSignal<WorkStatus>;
  /** Diameter in px for the dot variant. */
  size?: number;
  /** A soft ring behind the leading dot on a surface. */
  halo?: MaybeSignal<boolean>;
}

/** A decorative work-status mark by default; supplying an accessible name exposes the status. */
export function StatusDot(
  {
    status = "unknown",
    size = 8,
    halo = false,
    className,
    style,
    variant: _variant,
    ref,
    ...props
  }: StatusDotProps,
  context: Context<typeof StatusDot>,
) {
  const named = props["aria-label"] !== undefined || props["aria-labelledby"] !== undefined;
  const attributes = partAttributes([context.parts.root, ref], props);
  return (
    <span
      aria-hidden={named ? undefined : "true"}
      role={named ? "img" : undefined}
      {...props}
      {...attributes}
      className={className}
      data-status={status}
      data-halo={derived(() => (unwrap(halo) ? "true" : undefined))}
      style={{ ...(typeof style === "object" ? style : null), "--status-dot-size": `${size}px` }}
      ref={[context.parts.root, ref]}
    />
  );
}
StatusDot.meta = {
  name: "status-dot",
  parts: ["root"],
  style: defineStyleProps(statusDotOptions, { defaults: { variant: "dot" } }),
} as const;
