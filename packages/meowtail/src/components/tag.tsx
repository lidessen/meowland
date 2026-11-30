import { composePartRef, h, type Child, type Context, type Props } from "meowjsx";
import { Icon } from "../icons/icon";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";

import { tagOptions } from "./tag.options";
export { tagOptions } from "./tag.options";

export interface TagProps extends Props, ThemedProps<typeof tagOptions> {
  kind?: never;
  render?: (props: Props) => Child;
  /** Makes the tag removable, such as context attached to a draft; the host removes it. */
  onRemove?: () => void;
  /** Accessible name of the remove control, naming what goes: "Remove reference t-101". */
  removeLabel?: string;
}

/** A categorical or metadata label; use Pill for interactive filters. */
export function Tag(
  { children, kind: _kind, render, ref, onRemove, removeLabel, ...props }: TagProps,
  context: Context<typeof Tag>,
) {
  const bindings: Props = {
    ...props,
    "data-removable": onRemove ? "true" : undefined,
    ref: [composePartRef(context.parts.root), ref],
    children: [
      children,
      onRemove ? (
        <button
          type="button"
          aria-label={removeLabel ?? "Remove"}
          onClick={() => onRemove()}
          ref={context.parts.remove}
        >
          <Icon name="x" />
        </button>
      ) : null,
    ],
  };
  return render ? render(bindings) : <span {...bindings} />;
}
Tag.meta = {
  name: "tag",
  parts: ["root", "remove"],
  style: defineStyleProps(tagOptions, { defaults: { tone: "neutral", variant: "label" } }),
} as const;
