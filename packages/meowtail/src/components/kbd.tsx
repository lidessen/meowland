import { composePartRef, h, type Child, type Props, type Context } from "meowjsx";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { kbdOptions } from "./kbd.options";
import { attachPartAttributes } from "../internal/part-attributes";

export interface KbdProps extends Props, ThemedProps<typeof kbdOptions> {
  /** Display labels in reading order, fixed for the mount. */
  keys: readonly string[];
  /** Called once with the part bindings, including the default key labels as children. */
  render?: (props: Props) => Child;
}
/**
 * A keyboard shortcut, shown as keys. Effective key labels belong to the command owner, including
 * platform differences.
 */
export function Kbd(
  { keys, render, variant: _variant, children, ref, ...props }: KbdProps,
  context: Context<typeof Kbd>,
) {
  const bindings: Props = {
    ...props,
    children:
      children !== undefined
        ? children
        : keys.map((key) => (
            <kbd data-separator={key === "+" ? "true" : undefined} ref={context.parts.key}>
              {key}
            </kbd>
          )),
    ref: [composePartRef(context.parts.root), ref],
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <span {...bindings} />;
}
Kbd.meta = {
  name: "kbd",
  parts: ["root", "key"],
  style: defineStyleProps(kbdOptions, { defaults: { variant: "plain" } }),
} as const;
