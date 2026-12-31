import { composePartRef, h, type Child, type Context, type Props } from "meowjsx";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { createPartScope } from "../internal/part-scope";
import { sidebarContentOptions } from "./sidebar-content.options";
import { attachPartAttributes } from "../internal/part-attributes";
export { sidebarContentOptions } from "./sidebar-content.options";

export interface SidebarContentProps extends Props, ThemedProps<typeof sidebarContentOptions> {
  groups?: never;
  label?: never;
  activeId?: never;
  onSelect?: never;
  render?: (props: Props) => Child;
}
export interface SidebarContentPartProps extends Props {
  render?: (props: Props) => Child;
}
const sidebarContentScope =
  createPartScope<Context<typeof SidebarContent>["parts"]>("SidebarContent");
/**
 * A navigation landmark composed from groups and native links or actions.
 * @keyboard Tab, Shift+Tab | Move between the available navigation controls.
 * @keyboardFrom SidebarMenuButton
 */
export function SidebarContent(
  { children, render, layout: _layout, ref, ...props }: SidebarContentProps,
  context: Context<typeof SidebarContent>,
) {
  const bindings: Props = {
    ...props,
    ref: [composePartRef(context.parts.root), ref],
    children: (
      <sidebarContentScope.Provider value={context.parts}>{children}</sidebarContentScope.Provider>
    ),
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <nav {...bindings} />;
}
SidebarContent.meta = {
  name: "sidebar-content",
  parts: [
    "root",
    "group",
    "groupLabel",
    "menu",
    "menuButton",
    "menuIcon",
    "menuLabel",
    "menuBadge",
    "menuMeta",
    "menuDescription",
  ],
  style: defineStyleProps(sidebarContentOptions, { defaults: { layout: "list" } }),
} as const;
/** The parts of a `SidebarContent` that `SidebarMenuButton` paints itself with. */
export function useSidebarMenuParts() {
  const parts = sidebarContentScope.peek();
  return parts
    ? {
        root: parts.menuButton,
        icon: parts.menuIcon,
        label: parts.menuLabel,
        description: parts.menuDescription,
        badge: parts.menuBadge,
        meta: parts.menuMeta,
      }
    : null;
}
export function SidebarGroup(props: SidebarContentPartProps) {
  return sidebarContentScope.part("group", "section", props);
}
export function SidebarGroupLabel(props: SidebarContentPartProps) {
  return sidebarContentScope.part("groupLabel", "h2", props);
}
export function SidebarMenu(props: SidebarContentPartProps) {
  return sidebarContentScope.part("menu", "ul", props);
}
/** The structural list item around one `SidebarMenuButton`. */
export function SidebarMenuItem({ render, ...props }: SidebarContentPartProps) {
  sidebarContentScope.use();
  return render ? render(props) : <li {...props} />;
}
