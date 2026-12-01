import { warnWithoutName } from "../internal/accessible-name";
import { h, type Child, type Context, type Props } from "meowjsx";

export interface SidebarProps extends Props {
  /** The landmark name; the sidebar renders as an `aside` with this label. */
  "aria-label": string;
  label?: never;
  /** The top row, such as a workspace name and a create action. */
  header?: Child;
  /** A search or command entry under the header, usually a CommandTrigger. */
  search?: Child;
  /** Pinned at the bottom while the body scrolls, such as a status card. */
  footer?: Child;
  className?: Props["className"];
}

/**
 * An application sidebar on the canvas: a header, an optional search entry, a scrolling body
 * (usually a NavList) and a pinned footer. Navigation, routing and the narrow-screen layout
 * (rail or tab bar) stay with the host.
 */
export function Sidebar(
  { header, search, footer, className, children, ref, ...props }: SidebarProps,
  context: Context<typeof Sidebar>,
) {
  warnWithoutName("Sidebar", props);
  return (
    <aside {...props} className={className} ref={[context.parts.root, ref]}>
      {header ? <div ref={[context.parts.header]}>{header}</div> : null}
      {search ? <div ref={[context.parts.search]}>{search}</div> : null}
      <div ref={[context.parts.body]}>{children}</div>
      {footer ? <div ref={[context.parts.footer]}>{footer}</div> : null}
    </aside>
  );
}
Sidebar.meta = { name: "sidebar", parts: ["root", "header", "search", "body", "footer"] } as const;
