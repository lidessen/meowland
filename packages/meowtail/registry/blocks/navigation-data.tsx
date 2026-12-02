import { h, type Child } from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";
import {
  Badge,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuIcon,
  SidebarMenuLabel,
  SidebarMenuDescription,
  SidebarMenuBadge,
  SidebarMenuMeta,
} from "meowtail";

/** Data owned by the block host; the primitive itself remains composable. */
export interface BlockNavigationItem {
  id: string;
  label: Child;
  href?: string;
  icon?: Child;
  badge?: Child;
  badgeTone?: "neutral" | "accent";
  meta?: Child;
  description?: Child;
  disabled?: boolean;
}
export interface BlockNavigationGroup {
  id?: string;
  label?: Child;
  items: readonly BlockNavigationItem[];
}
export function NavigationData(props: {
  label: string;
  groups: readonly BlockNavigationGroup[];
  activeId?: MaybeSignal<string>;
  onSelect?: (item: BlockNavigationItem) => void;
  layout?: MaybeSignal<"list" | "rail" | "bar">;
  className?: string;
}) {
  return (
    <SidebarContent aria-label={props.label} layout={props.layout} className={props.className}>
      {props.groups.map((group) => (
        <SidebarGroup id={group.id}>
          {group.label !== undefined && group.label !== null && group.label !== false ? (
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
          ) : null}
          <SidebarMenu>
            {group.items.map((item) => (
              <SidebarMenuItem>
                <SidebarMenuButton
                  current={derived(() => unwrap(props.activeId) === item.id)}
                  disabled={item.disabled}
                  onClick={item.href === undefined ? () => props.onSelect?.(item) : undefined}
                  render={
                    item.href !== undefined
                      ? (bindings) => <a {...bindings} href={item.href} />
                      : undefined
                  }
                >
                  {item.icon !== undefined && item.icon !== null && item.icon !== false ? (
                    <SidebarMenuIcon>{item.icon}</SidebarMenuIcon>
                  ) : null}
                  <SidebarMenuLabel>{item.label}</SidebarMenuLabel>
                  {item.description !== undefined &&
                  item.description !== null &&
                  item.description !== false ? (
                    <SidebarMenuDescription>{item.description}</SidebarMenuDescription>
                  ) : null}
                  {item.badge !== undefined && item.badge !== null && item.badge !== false ? (
                    <SidebarMenuBadge>
                      {item.badgeTone === "accent" &&
                      (typeof item.badge === "string" || typeof item.badge === "number") ? (
                        <Badge tone="accent">{item.badge}</Badge>
                      ) : (
                        item.badge
                      )}
                    </SidebarMenuBadge>
                  ) : null}
                  {item.meta !== undefined && item.meta !== null && item.meta !== false ? (
                    <SidebarMenuMeta>{item.meta}</SidebarMenuMeta>
                  ) : null}
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      ))}
    </SidebarContent>
  );
}
