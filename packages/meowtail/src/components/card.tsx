import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { derived, unwrap } from "meowjsx/signal";
import { CardHostBoundary, containedHost } from "../shared/host-context";
import {
  composePartRef,
  createContext,
  useContext,
  h,
  type Child,
  type Props,
  type Context,
} from "meowjsx";

const CardDepth = createContext(0);

import { cardOptions } from "./card.options";
import { attachPartAttributes } from "../internal/part-attributes";
export { cardOptions } from "./card.options";

export interface CardProps extends Props, ThemedProps<typeof cardOptions> {
  as?: never;
  render?: (props: Props) => Child;
  className?: Props["className"];
}

/** A bordered surface that groups one object's title, content and actions. */
export function Card(
  { children, render, variant = "auto", ref, ...props }: CardProps,
  context: Context<typeof Card>,
) {
  const depth = useContext(CardDepth);
  const embedded = derived(
    () => unwrap(variant) === "embedded" || (unwrap(variant) === "auto" && depth > 0),
  );
  const bindings: Props = {
    ...props,
    "data-card-depth": depth,
    ref: [composePartRef(context.parts.root), ref],
    children: (
      <CardDepth.Provider value={depth + 1}>
        <CardHostBoundary.Provider value={embedded}>
          {containedHost(children)}
        </CardHostBoundary.Provider>
      </CardDepth.Provider>
    ),
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <div {...bindings} />;
}
Card.meta = {
  name: "card",
  parts: ["root"],
  style: defineStyleProps(cardOptions, { defaults: { variant: "auto" } }),
} as const;
