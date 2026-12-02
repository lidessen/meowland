import { warnWithoutName } from "../internal/accessible-name";
import { createPartScope, takeParts, type PartProps } from "../internal/part-scope";
import { h, type Context, type Props } from "meowjsx";

export interface SidebarProps extends Props {
  /** The landmark name; the sidebar renders as an `aside` with this label. */
  "aria-label": string;
  label?: never;
  header?: never;
  search?: never;
  footer?: never;
  className?: Props["className"];
}

const sidebar = createPartScope<Context<typeof Sidebar>["parts"]>("Sidebar");

/**
 * An application sidebar on the canvas: a `SidebarHeader`, an optional `SidebarSearch`, a
 * scrolling body (usually a SidebarContent) and a pinned `SidebarFooter`. Compose the regions as direct
 * children in any order; the sidebar lifts them out of its children by component identity and
 * lays them around the body, so every other child scrolls with the body. A region wrapped in
 * another element, Fragment or Signal throws in development. Navigation, routing and the narrow-screen layout
 * (rail or tab bar) stay with the host.
 */
export function Sidebar(
  { className, children, ref, ...props }: SidebarProps,
  context: Context<typeof Sidebar>,
) {
  warnWithoutName("Sidebar", props);
  const {
    parts: [header, search, footer],
    rest: body,
  } = takeParts(children, SidebarHeader, SidebarSearch, SidebarFooter);
  return (
    <aside {...props} className={className} ref={[context.parts.root, ref]}>
      <sidebar.Provider value={context.parts}>
        <sidebar.Lift>
          {header}
          {search}
        </sidebar.Lift>
        <div ref={[context.parts.body]}>{body}</div>
        <sidebar.Lift>{footer}</sidebar.Lift>
      </sidebar.Provider>
    </aside>
  );
}
Sidebar.meta = { name: "sidebar", parts: ["root", "header", "search", "body", "footer"] } as const;

/** The top row, such as a workspace name and a create action. */
export function SidebarHeader(props: PartProps) {
  return sidebar.lifted("header", "div", props);
}
/** A search or command entry under the header, usually a CommandTrigger. */
export function SidebarSearch(props: PartProps) {
  return sidebar.lifted("search", "div", props);
}
/** Pinned at the bottom while the body scrolls, such as a status card. */
export function SidebarFooter(props: PartProps) {
  return sidebar.lifted("footer", "div", props);
}
