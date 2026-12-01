import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { warnWithoutName } from "../internal/accessible-name";
import { h, type Props, type Context } from "meowjsx";
import { type MaybeSignal } from "meowjsx/signal";

import { iconButtonOptions } from "./icon-button.options";
export { iconButtonOptions } from "./icon-button.options";

export interface IconButtonProps extends Props, ThemedProps<typeof iconButtonOptions> {
  /** The accessible name; a Signal keeps it live (e.g. Copy → Copied). */
  "aria-label": MaybeSignal<string>;
  label?: never;
  className?: Props["className"];
}

/**
 * A button that shows only an icon and carries its name for assistive technology.
 * @keyboardFrom Button
 */
export function IconButton(
  { children, className, ...props }: IconButtonProps,
  context: Context<typeof IconButton>,
) {
  warnWithoutName("IconButton", props);
  return (
    <button
      {...props}
      type={props.type ?? "button"}
      className={className}
      ref={[context.parts.root, props.ref]}
    >
      {children}
    </button>
  );
}
IconButton.meta = {
  name: "icon-button",
  parts: ["root"],
  style: defineStyleProps(iconButtonOptions, { defaults: { size: "default" } }),
} as const;
