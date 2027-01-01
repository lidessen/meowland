import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { composePartRef, h, type Child, type Props, type Context } from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";
import { XIcon } from "../internal/chrome-icons";

import { badgeOptions } from "./badge.options";
import { attachPartAttributes } from "../internal/part-attributes";
export { badgeOptions } from "./badge.options";

export interface BadgeLabels {
  /** The remove control's accessible name when `removeLabel` is not given. Defaults to "Remove". */
  remove?: string;
}

export interface BadgeProps extends Props, ThemedProps<typeof badgeOptions> {
  /** A count, the host's formatted count such as "99+", or a short label or fact. */
  children?: Child;
  /** Live built-in copy for the remove control. */
  labels?: MaybeSignal<BadgeLabels>;
  render?: (props: Props) => Child;
  /** Makes the badge removable, such as context attached to a draft; the host removes it. */
  onRemove?: () => void;
  /** Accessible name of the remove control, naming what goes: "Remove reference t-101". */
  removeLabel?: string;
}

/**
 * A short, non-interactive label: a count, a category, a path or a fact. Use Toggle for an
 * interactive filter and a status carrier for a status.
 */
export function Badge(
  {
    children,
    render,
    ref,
    onRemove,
    removeLabel,
    labels,
    variant: _variant,
    tone: _tone,
    size: _size,
    ...props
  }: BadgeProps,
  context: Context<typeof Badge>,
) {
  const bindings: Props = {
    ...props,
    "data-removable": onRemove ? "true" : undefined,
    ref: [composePartRef(context.parts.root), ref],
    children: onRemove
      ? [
          children,
          <button
            type="button"
            aria-label={removeLabel ?? derived(() => unwrap(labels)?.remove ?? "Remove")}
            onClick={() => onRemove()}
            ref={context.parts.remove}
          >
            <XIcon />
          </button>,
        ]
      : children,
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <span {...bindings} />;
}
Badge.meta = {
  name: "badge",
  parts: ["root", "remove"],
  style: defineStyleProps(badgeOptions, {
    defaults: { variant: "soft", tone: "neutral", size: "default" },
  }),
} as const;
