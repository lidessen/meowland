import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Context,
  type Props,
} from "meowjsx";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import {
  NavItem,
  NavItemBadge,
  NavItemDescription,
  NavItemIcon,
  NavItemLabel,
  NavItemMeta,
  navItemPresentation,
  type NavItemProps,
} from "./nav-item";
import { navListOptions } from "./nav-list.options";
export { navListOptions } from "./nav-list.options";

export interface NavListProps extends Props, ThemedProps<typeof navListOptions> {
  groups?: never;
  label?: never;
  activeId?: never;
  onSelect?: never;
  render?: (props: Props) => Child;
}
export interface NavListPartProps extends Props {
  render?: (props: Props) => Child;
}
const navListContext = createContext<Context<typeof NavList>["parts"] | null>(null);
function useParts() {
  const parts = useContext(navListContext);
  if (!parts) throw new Error("NavList parts require a NavList");
  return parts;
}
/**
 * A navigation landmark composed from groups and native links or actions.
 * @keyboard Tab, Shift+Tab | Move between the available navigation controls.
 * @keyboardFrom NavItem
 */
export function NavList(
  { children, render, ref, ...props }: NavListProps,
  context: Context<typeof NavList>,
) {
  const bindings: Props = {
    ...props,
    ref: [composePartRef(context.parts.root), ref],
    children: <navListContext.Provider value={context.parts}>{children}</navListContext.Provider>,
  };
  return render ? render(bindings) : <nav {...bindings} />;
}
NavList.meta = {
  name: "nav-list",
  parts: [
    "root",
    "group",
    "groupTitle",
    "list",
    "item",
    "icon",
    "label",
    "badge",
    "meta",
    "description",
  ],
  style: defineStyleProps(navListOptions, { defaults: { layout: "list" } }),
} as const;
export function NavListGroup({ render, ref, ...props }: NavListPartProps) {
  const parts = useParts();
  const bindings: Props = { ...props, ref: [composePartRef(parts.group), ref] };
  return render ? render(bindings) : <section {...bindings} />;
}
export function NavListGroupTitle({ render, ref, ...props }: NavListPartProps) {
  const parts = useParts();
  const bindings: Props = { ...props, ref: [composePartRef(parts.groupTitle), ref] };
  return render ? render(bindings) : <h2 {...bindings} />;
}
export function NavListList({ render, ref, ...props }: NavListPartProps) {
  const parts = useParts();
  const bindings: Props = { ...props, ref: [composePartRef(parts.list), ref] };
  return render ? render(bindings) : <ul {...bindings} />;
}
/**
 * One list row containing a native button or a rendered link.
 * @keyboardFrom NavItem
 */
export function NavListItem(props: NavItemProps) {
  const parts = useParts();
  return (
    <li>
      <navItemPresentation.Provider
        value={{
          root: parts.item,
          icon: parts.icon,
          label: parts.label,
          description: parts.description,
          badge: parts.badge,
          meta: parts.meta,
        }}
      >
        <NavItem {...props} />
      </navItemPresentation.Provider>
    </li>
  );
}
export const NavListItemIcon = NavItemIcon;
export const NavListItemLabel = NavItemLabel;
export const NavListItemDescription = NavItemDescription;
export const NavListItemBadge = NavItemBadge;
export const NavListItemMeta = NavItemMeta;
