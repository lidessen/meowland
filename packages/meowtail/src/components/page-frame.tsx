import { type Props, type Context, h } from "meowjsx";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { isSignal, unwrap } from "meowjsx/signal";
import { attachExistingScrollArea } from "../internal/existing-scroll-area";
import { createPartScope, takeParts, type PartProps } from "../internal/part-scope";

import { partAttributes } from "../internal/part-attributes";
import { pageFrameOptions } from "./page-frame.options";
export { pageFrameOptions } from "./page-frame.options";

export interface PageFrameProps extends Props, ThemedProps<typeof pageFrameOptions> {
  header?: never;
  toolbar?: never;
  notice?: never;
  footer?: never;
  className?: Props["className"];
}

const frame = createPartScope<Context<typeof PageFrame>["parts"]>("PageFrame");

/**
 * A frame with fixed chrome and a body that takes the remaining space; the parent owns the
 * chrome. Compose the chrome as direct children: a `PageFrameToolbar`, a `PageFrameHeader`, a
 * `PageFrameNotice` and a `PageFrameFooter`. The frame lifts them out by component identity and
 * lays them around the body in that order, whatever order they were written in; every other
 * child is the body.
 */
export function PageFrame(
  {
    children,
    className,
    variant: _variant,
    scrollOwner,
    headerPlacement: _headerPlacement,
    bodyInset: _bodyInset,
    ...props
  }: PageFrameProps,
  context: Context<typeof PageFrame>,
) {
  const {
    parts: [toolbar, header, notice, footer],
    rest: body,
  } = takeParts(children, PageFrameToolbar, PageFrameHeader, PageFrameNotice, PageFrameFooter);
  const attributes = partAttributes([context.parts.root, props.ref], props);
  const attachBody = (element: HTMLElement) => {
    let detach: (() => void) | undefined;
    const sync = () => {
      const active = unwrap(scrollOwner) === "layout";
      if (active && !detach) detach = attachExistingScrollArea(element);
      else if (!active && detach) {
        detach();
        detach = undefined;
      }
    };
    sync();
    const unsubscribe = isSignal(scrollOwner) ? scrollOwner.subscribe(sync) : undefined;
    return () => {
      unsubscribe?.();
      detach?.();
    };
  };
  return (
    <section {...props} {...attributes} className={className} ref={[context.parts.root, props.ref]}>
      <frame.Provider value={context.parts}>
        <frame.Lift>
          {toolbar}
          {header}
          {notice}
        </frame.Lift>
        <div ref={[context.parts.body, attachBody]}>{body}</div>
        <frame.Lift>{footer}</frame.Lift>
      </frame.Provider>
    </section>
  );
}
PageFrame.meta = {
  name: "page-frame",
  parts: ["root", "toolbar", "header", "notice", "body", "footer"],
  style: defineStyleProps(pageFrameOptions, {
    defaults: {
      variant: "page",
      scrollOwner: "content",
      headerPlacement: "canvas",
      bodyInset: "none",
    },
  }),
} as const;

/** A bar above the header for navigation or view controls. */
export function PageFrameToolbar(props: PartProps) {
  return frame.lifted("toolbar", "div", props);
}
/** The frame's title block. */
export function PageFrameHeader(props: PartProps) {
  return frame.lifted("header", "div", props);
}
/** A full-width status or alert row between the header and the body. */
export function PageFrameNotice(props: PartProps) {
  return frame.lifted("notice", "div", props);
}
/** A persistent region after the body, typically a composer or action bar. */
export function PageFrameFooter(props: PartProps) {
  return frame.lifted("footer", "div", props);
}
