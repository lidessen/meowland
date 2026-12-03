import { warnWithoutName } from "../internal/accessible-name";
import { createPartScope, takeParts, type PartProps } from "../internal/part-scope";
import { useSidebarShell } from "../internal/sidebar-shell";
import { elementId } from "../shared/element-id";
import { h, type Context, type Props } from "meowjsx";
import { derived } from "meowjsx/signal";

export interface SidebarProps extends Props {
  /**
   * The landmark name; the sidebar renders as an `aside` with this label. In a `SidebarProvider`
   * it is also the accessible name of the drawer the sidebar moves into.
   */
  "aria-label": string;
  /**
   * Inside a `SidebarProvider`: `"offcanvas"` (the default) lets the sidebar collapse and hides it
   * with `hidden` when it does; `"icon"` collapses it to a column of icons instead, where each
   * `SidebarMenuButton` keeps its name and shows its label in a tooltip, and group labels,
   * descriptions, meta and the search are hidden; `"none"` keeps it always present. Fixed for the
   * mount. Without a provider the sidebar always renders. The drawer a compact shell presents is
   * always expanded.
   */
  collapsible?: "offcanvas" | "icon" | "none";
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
 * another element, Fragment or Signal throws in development. Inside a `SidebarProvider` the sidebar
 * collapses (hidden, or to an icon column with `collapsible="icon"`) and takes the shell's
 * narrow-screen layout, a modal drawer, as the same element. In icon mode the header and footer keep
 * only their first child, so put the icon or avatar first. On its own it always renders. Navigation and routing stay with the host.
 */
export function Sidebar(
  { collapsible = "offcanvas", className, children, ref, ...props }: SidebarProps,
  context: Context<typeof Sidebar>,
) {
  warnWithoutName("Sidebar", props);
  const shell = useSidebarShell();
  let shellBindings: Props = {};
  if (shell) {
    const id = typeof props.id === "string" ? props.id : elementId("sidebar");
    shell.collapsible.value = collapsible;
    shell.asideId.value = id;
    shell.label.value = typeof props["aria-label"] === "string" ? props["aria-label"] : undefined;
    shellBindings = {
      id,
      hidden: derived(() => collapsible === "offcanvas" && shell.collapsed.value),
      "data-collapsed": derived(() => (shell.collapsed.value ? "" : undefined)),
      "data-collapsible": collapsible,
    };
  }
  const {
    parts: [header, search, footer],
    rest: body,
  } = takeParts(children, SidebarHeader, SidebarSearch, SidebarFooter);
  return (
    <aside
      {...props}
      {...shellBindings}
      className={className}
      ref={[
        context.parts.root,
        ref,
        shell ? (element: HTMLElement) => shell.registerAside(element) : undefined,
      ]}
    >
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
