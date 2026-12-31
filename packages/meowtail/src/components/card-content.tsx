import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { h, useContext, type Props, type Context } from "meowjsx";
import { derived, unwrap } from "meowjsx/signal";

import { CardHostBoundary, HostContext } from "../shared/host-context";
import { partAttributes } from "../internal/part-attributes";
import { cardContentOptions } from "./card-content.options";
export { cardContentOptions } from "./card-content.options";

export interface CardContentProps extends Props, ThemedProps<typeof cardContentOptions> {
  className?: Props["className"];
}

/** Provides the card's edge contract to direct consumers. Shared keeps their content inside
 * the reading inset; bleed-inline reaches both card edges. Embedded cards stay contained. */
export function CardContent(
  { children, className, edge = "contained", ref, ...props }: CardContentProps,
  context: Context<typeof CardContent>,
) {
  const boundary = useContext(CardHostBoundary);
  const hostEdge = derived(() => (unwrap(boundary) ? "contained" : (unwrap(edge) ?? "contained")));
  const attributes = partAttributes([context.parts.root, ref], props);
  return (
    <div {...props} {...attributes} className={className} ref={[context.parts.root, ref]}>
      <HostContext.Provider value={hostEdge}>{children}</HostContext.Provider>
    </div>
  );
}
CardContent.meta = {
  name: "card-content",
  parts: ["root"],
  style: defineStyleProps(cardContentOptions, { defaults: { edge: "contained" } }),
} as const;
