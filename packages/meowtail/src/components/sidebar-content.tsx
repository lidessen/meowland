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
import { sidebarContentOptions } from "./sidebar-content.options";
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
const sidebarContentContext = createContext<Context<typeof SidebarContent>["parts"] | null>(null);
function useParts() {
  const parts = useContext(sidebarContentContext);
  if (!parts) throw new Error("SidebarContent parts require a SidebarContent");
  return parts;
}
/**
 * A navigation landmark composed from groups and native links or actions.
 * @keyboard Tab, Shift+Tab | Move between the available navigation controls.
 * @keyboardFrom SidebarMenuButton
 */
export function SidebarContent(
  { children, render, ref, ...props }: SidebarContentProps,
  context: Context<typeof SidebarContent>,
) {
  const bindings: Props = {
    ...props,
    ref: [composePartRef(context.parts.root), ref],
    children: (
      <sidebarContentContext.Provider value={context.parts}>
        {children}
      </sidebarContentContext.Provider>
    ),
  };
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
  const parts = useContext(sidebarContentContext);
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
export function SidebarGroup({ render, ref, ...props }: SidebarContentPartProps) {
  const parts = useParts();
  const bindings: Props = { ...props, ref: [composePartRef(parts.group), ref] };
  return render ? render(bindings) : <section {...bindings} />;
}
export function SidebarGroupLabel({ render, ref, ...props }: SidebarContentPartProps) {
  const parts = useParts();
  const bindings: Props = { ...props, ref: [composePartRef(parts.groupLabel), ref] };
  return render ? render(bindings) : <h2 {...bindings} />;
}
export function SidebarMenu({ render, ref, ...props }: SidebarContentPartProps) {
  const parts = useParts();
  const bindings: Props = { ...props, ref: [composePartRef(parts.menu), ref] };
  return render ? render(bindings) : <ul {...bindings} />;
}
/** The structural list item around one `SidebarMenuButton`. */
export function SidebarMenuItem({ render, ...props }: SidebarContentPartProps) {
  useParts();
  return render ? render(props) : <li {...props} />;
}
