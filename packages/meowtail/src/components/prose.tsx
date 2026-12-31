import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { composePartRef, h, type Child, type Props, type Context } from "meowjsx";

import { containedHost } from "../shared/host-context";
import { proseOptions } from "./prose.options";
import { attachPartAttributes } from "../internal/part-attributes";
export { proseOptions } from "./prose.options";

export interface ProseProps extends Props, ThemedProps<typeof proseOptions> {
  as?: never;
  render?: (props: Props) => Child;
  className?: Props["className"];
}

/**
 * Long-form reading content. Native headings, paragraphs, lists, quotes, code,
 * rules and tables inside it take the same reading rhythm as chat markdown;
 * arranging controls and cards stays with Stack, Inline and Grid.
 */
export function Prose(
  { render, children, measure: _measure, ref, ...props }: ProseProps,
  context: Context<typeof Prose>,
) {
  const bindings: Props = {
    ...props,
    children: containedHost(children),
    ref: [composePartRef(context.parts.root), ref],
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <div {...bindings} />;
}
Prose.meta = {
  name: "prose",
  parts: ["root"],
  style: defineStyleProps(proseOptions, { defaults: { measure: "reading" } }),
} as const;
