import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { composePartRef, h, type Child, type Props, type Context } from "meowjsx";

import { badgeOptions } from "./badge.options";
export { badgeOptions } from "./badge.options";

export interface BadgeProps extends Props, ThemedProps<typeof badgeOptions> {
  render?: (props: Props) => Child;
}

/** A non-interactive count or short label. */
export function Badge(
  { children, render, ref, ...props }: BadgeProps,
  context: Context<typeof Badge>,
) {
  const bindings: Props = { ...props, children, ref: [composePartRef(context.parts.root), ref] };
  return render ? render(bindings) : <span {...bindings} />;
}
Badge.meta = {
  name: "badge",
  parts: ["root"],
  style: defineStyleProps(badgeOptions, {
    defaults: { variant: "soft", tone: "neutral", size: "default" },
  }),
} as const;
