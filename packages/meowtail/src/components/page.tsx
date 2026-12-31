import { h, type Props, type Context } from "meowjsx";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { Container } from "./container";
import { partAttributes } from "../internal/part-attributes";
import { pageOptions } from "./page.options";
export { pageOptions } from "./page.options";
import { sectionLevelContext } from "./heading-level";
import { createPartScope, type PartProps } from "../internal/part-scope";

export type PageWidth = "narrow" | "content" | "wide" | "full";

export interface PageProps extends Props, ThemedProps<typeof pageOptions> {
  title?: never;
  description?: never;
  actions?: never;
  eyebrow?: never;
  leading?: never;
  header?: never;
  toolbar?: never;
  notice?: never;
  /**
   * Content width, forwarded to the existing `Container`; default `content`.
   * Fixed for the mount: the width is chosen when the page mounts, so pass a new
   * key or remount to switch widths.
   */
  width?: PageWidth;
  className?: Props["className"];
}

const page = createPartScope<Context<typeof Page>["parts"]>("Page");

/**
 * A content page inside an existing host region. Compose the page from its children in reading
 * order: an identity block (`PageHeading` with `PageEyebrow` above a `PageHeader`, or a bare
 * `PageHeader`), then `PageToolbar` and `PageNotice` when needed, then the content. The page
 * owns the vertical rhythm between those regions. It creates no viewport and owns no scrolling;
 * `PageFrame` stays the frame primitive for shells and dialogs. `align="center"` centers the
 * column on the block axis for a page with one focused task (sign in, not found, an error, an empty
 * workspace); it fills the space it is given and never clips a column taller than that space.
 */
export function Page(
  { width = "content", className, children, align: _align, ...props }: PageProps,
  context: Context<typeof Page>,
) {
  const attributes = partAttributes([context.parts.root, props.ref], props);
  return (
    <div {...props} {...attributes} className={className} ref={[context.parts.root, props.ref]}>
      {h(
        Container,
        { width },
        h(
          sectionLevelContext.Provider,
          { value: 1 },
          <page.Provider value={context.parts}>
            <div ref={[context.parts.content]}>{children}</div>
          </page.Provider>,
        ),
      )}
    </div>
  );
}
Page.meta = {
  name: "page",
  parts: ["root", "heading", "eyebrow", "toolbar", "notice", "content"],
  style: defineStyleProps(pageOptions, { defaults: { align: "start" } }),
} as const;

/** The identity block: an optional `PageEyebrow` above a `PageHeader`. */
export function PageHeading(props: PartProps) {
  return page.part("heading", "div", props);
}
/** A small label above the page title. */
export function PageEyebrow(props: PartProps) {
  return page.part("eyebrow", "p", props);
}
/** A bar below the identity block for filters or view controls. */
export function PageToolbar(props: PartProps) {
  return page.part("toolbar", "div", props);
}
/** A status row between the identity block and the content. */
export function PageNotice(props: PartProps) {
  return page.part("notice", "div", props);
}
