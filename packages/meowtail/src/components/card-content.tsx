import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { h, type Props, type Context } from "meowjsx";

import { cardContentOptions } from "./card-content.options";
export { cardContentOptions } from "./card-content.options";

export interface CardContentProps extends Props, ThemedProps<typeof cardContentOptions> {
  className?: Props["className"];
}

/** The body of a card. With paint="flush-inline", a direct Table in a padded Card shares
 * its perimeter. Prose, wrappers and tables inside embedded cards keep their usual insets. */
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
