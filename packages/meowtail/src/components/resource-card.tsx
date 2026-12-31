import { type Props, type Context, h } from "meowjsx";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { nestedHeadingLevel } from "./heading-level";
import { createPartScope, type PartProps } from "../internal/part-scope";
import { partAttributes } from "../internal/part-attributes";
import { resourceCardOptions } from "./resource-card.options";

export { resourceCardOptions } from "./resource-card.options";

export interface ResourceCardProps extends Props, ThemedProps<typeof resourceCardOptions> {
  /** Retired. Use `variant`. */
  tone?: never;
  title?: never;
  subtitle?: never;
  icon?: never;
  status?: never;
  description?: never;
  actions?: never;
  identity?: never;
  className?: Props["className"];
}

const card = createPartScope<Context<typeof ResourceCard>["parts"]>("ResourceCard");

/**
 * One prepared capability on an overview page: what it is, whether it runs, what to do next.
 * Compose it from `ResourceCardHead` (icon, copy and status), `ResourceCardDescription`, its
 * content and `ResourceCardActions`. The title sits one heading level below the surrounding
 * `Page` or `Section`.
 */
export function ResourceCard(
  { className, children, variant: _variant, ...props }: ResourceCardProps,
  context: Context<typeof ResourceCard>,
) {
  const attributes = partAttributes([context.parts.root, props.ref], props);
  return (
    <article {...props} {...attributes} className={className} ref={[context.parts.root, props.ref]}>
      <card.Provider value={context.parts}>{children}</card.Provider>
    </article>
  );
}
ResourceCard.meta = {
  name: "resource-card",
  parts: [
    "root",
    "head",
    "icon",
    "copy",
    "title",
    "subtitle",
    "status",
    "description",
    "actions",
    "identity",
  ],
  style: defineStyleProps(resourceCardOptions, { defaults: { variant: "default" } }),
} as const;

/** The top row: an optional icon, the copy block and the state. */
export function ResourceCardHead(props: PartProps) {
  return card.part("head", "div", props);
}
/** A decorative mark before the copy. */
export function ResourceCardIcon(props: PartProps) {
  return card.part("icon", "span", { "aria-hidden": "true", ...props });
}
/** Groups the title and the subtitle. */
export function ResourceCardCopy(props: PartProps) {
  return card.part("copy", "div", props);
}
/** The card's heading, one level below the surrounding region. */
export function ResourceCardTitle(props: PartProps) {
  return card.part("title", `h${nestedHeadingLevel()}`, props);
}
/** What kind of thing it is, for example "Channel · Message card". */
export function ResourceCardSubtitle(props: PartProps) {
  return card.part("subtitle", "span", props);
}
/** The state in words with its dot. */
export function ResourceCardStatus(props: PartProps) {
  return card.part("status", "span", props);
}
export function ResourceCardDescription(props: PartProps) {
  return card.part("description", "p", props);
}
/** Next steps, with the identity at the row's end. */
export function ResourceCardActions(props: PartProps) {
  return card.part("actions", "div", props);
}
/** The checkable technical identity, shown in monospace and low weight. */
export function ResourceCardIdentity(props: PartProps) {
  return card.part("identity", "span", props);
}
