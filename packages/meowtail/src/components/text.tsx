import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { composePartRef, h, type Child, type Context, type Props } from "meowjsx";

/**
 * The text roles a host places between components. Each role is one the theme
 * already uses: body copy, secondary (supporting) copy, a label that names
 * something in a compact surface, caption-size notes, and the small-caps
 * eyebrow that labels a group. Field labels stay with Field, headings with
 * Section and PageHeader, and code with the code components.
 */
import { textOptions } from "./text.options";
import { attachPartAttributes } from "../internal/part-attributes";
export { textOptions } from "./text.options";

export interface TextProps extends Props, ThemedProps<typeof textOptions> {
  as?: never;
  /** A paragraph by default. Use a span for a run inside a line. */
  render?: (props: Props) => Child;
  className?: Props["className"];
}

/**
 * One run of copy in a theme text role. Emphasis and fine print keep their
 * native elements (`strong`, `em`, `small`) inside it.
 */
export function Text(
  { render, children, variant: _variant, ref, ...props }: TextProps,
  context: Context<typeof Text>,
) {
  const bindings: Props = { ...props, children, ref: [composePartRef(context.parts.root), ref] };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <p {...bindings} />;
}
Text.meta = {
  name: "text",
  parts: ["root"],
  style: defineStyleProps(textOptions, { defaults: { variant: "body" } }),
} as const;
