import { composePartRef, h, type Child, type Context, type Props } from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";
import { Icon } from "../icons/icon";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";

import { tagOptions } from "./tag.options";
export { tagOptions } from "./tag.options";

export interface TagLabels {
  /** The remove control's accessible name when `removeLabel` is not given. Defaults to "Remove". */
  remove?: string;
}
export interface TagProps extends Props, ThemedProps<typeof tagOptions> {
  /** Live built-in copy for the remove control. */
  labels?: MaybeSignal<TagLabels>;
  kind?: never;
  render?: (props: Props) => Child;
  /** Makes the tag removable, such as context attached to a draft; the host removes it. */
  onRemove?: () => void;
  /** Accessible name of the remove control, naming what goes: "Remove reference t-101". */
  removeLabel?: string;
}

/** A categorical or metadata label; use Toggle for interactive filters. */
export function Tag(
  { children, render, ref, onRemove, removeLabel, labels, ...props }: TagProps,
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
          aria-label={removeLabel ?? derived(() => unwrap(labels)?.remove ?? "Remove")}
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
  style: defineStyleProps(tagOptions, { defaults: { tone: "neutral", variant: "default" } }),
} as const;
