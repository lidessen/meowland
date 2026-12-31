import { composePartRef, h, type Child, type Props, type Context } from "meowjsx";
import { nestedHeadingLevel } from "./heading-level";
import { attachPartAttributes } from "../internal/part-attributes";

export interface CardTitleProps extends Props {
  as?: never;
  /** Defaults to one level below the surrounding page or section heading. */
  render?: (props: Props) => Child;
  className?: Props["className"];
}

/** The title of a card. */
export function CardTitle(
  { render, children, ref, ...props }: CardTitleProps,
  context: Context<typeof CardTitle>,
) {
  const tag = `h${nestedHeadingLevel()}`;
  const bindings: Props = { ...props, children, ref: [composePartRef(context.parts.root), ref] };
  attachPartAttributes(bindings);
  return render ? render(bindings) : h(tag, bindings);
}
CardTitle.meta = { name: "card-title", parts: ["root"] } as const;
