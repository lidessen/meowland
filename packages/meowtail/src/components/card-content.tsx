import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { h, type Props, type Context } from "meowjsx";

import { cardContentOptions } from "./card-content.options";
export { cardContentOptions } from "./card-content.options";

export interface CardContentProps extends Props, ThemedProps<typeof cardContentOptions> {
  className?: Props["className"];
}

/** In a padded Card, a direct Table keeps its frame by default. Use paint="inset" to
 * share the frame within the reading area or paint="flush-inline" to reach both edges.
 * Prose, wrappers and embedded cards keep their usual layout. */
export function CardContent(
  { children, className, ref, ...props }: CardContentProps,
  context: Context<typeof CardContent>,
) {
  return (
    <div {...props} className={className} ref={[context.parts.root, ref]}>
      {children}
    </div>
  );
}
CardContent.meta = {
  name: "card-content",
  parts: ["root"],
  style: defineStyleProps(cardContentOptions, { defaults: { paint: "contained" } }),
} as const;
