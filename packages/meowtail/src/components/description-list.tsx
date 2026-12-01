import { type Props, type Context, h } from "meowjsx";
import { createPartScope, takeParts, type PartProps } from "../internal/part-scope";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";

import { descriptionListOptions } from "./description-list.options";
export { descriptionListOptions } from "./description-list.options";

export interface DescriptionListProps extends Props, ThemedProps<typeof descriptionListOptions> {
  className?: Props["className"];
}

/** Related terms and values share a natural label column within the available width. */
export function DescriptionList(
  { children, ...props }: DescriptionListProps,
  context: Context<typeof DescriptionList>,
) {
  return (
    <dl {...props} ref={[context.parts.root, props.ref]}>
      {children}
    </dl>
  );
}
DescriptionList.meta = {
  name: "description-list",
  parts: ["root"],
  style: defineStyleProps(descriptionListOptions, { defaults: { layout: "auto" } }),
} as const;

export interface DescriptionItemProps extends Props {
  term?: never;
  className?: Props["className"];
}

const descriptionItem =
  createPartScope<Context<typeof DescriptionItem>["parts"]>("DescriptionItem");

/**
 * A native description group. Put a `DescriptionItemTerm` among the children; the item lifts it
 * out in front of the value, and every other child composes the value from text and existing
 * layout components.
 */
export function DescriptionItem(
  { children, ...props }: DescriptionItemProps,
  context: Context<typeof DescriptionItem>,
) {
  const {
    parts: [term],
    rest,
  } = takeParts(children, DescriptionItemTerm);
  return (
    <div {...props} ref={[context.parts.root, props.ref]}>
      <descriptionItem.Provider value={context.parts}>{term}</descriptionItem.Provider>
      <dd ref={[context.parts.value]}>{rest}</dd>
    </div>
  );
}
DescriptionItem.meta = { name: "description-item", parts: ["root", "term", "value"] } as const;

/** The name of the fact, rendered as the group's native `dt`. */
export function DescriptionItemTerm(props: PartProps) {
  return descriptionItem.part("term", "dt", props);
}
