import { h, type Child } from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";
import {
  Badge,
  NavList,
  NavListGroup,
  NavListGroupTitle,
  NavListList,
  NavListItem,
  NavListItemIcon,
  NavListItemLabel,
  NavListItemDescription,
  NavListItemBadge,
  NavListItemMeta,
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
    <NavList aria-label={props.label} layout={props.layout} className={props.className}>
      {props.groups.map((group) => (
        <NavListGroup id={group.id}>
          {group.label !== undefined && group.label !== null && group.label !== false ? (
            <NavListGroupTitle>{group.label}</NavListGroupTitle>
          ) : null}
          <NavListList>
            {group.items.map((item) => (
              <NavListItem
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
                  <NavListItemIcon>{item.icon}</NavListItemIcon>
                ) : null}
                <NavListItemLabel>{item.label}</NavListItemLabel>
                {item.description !== undefined &&
                item.description !== null &&
                item.description !== false ? (
                  <NavListItemDescription>{item.description}</NavListItemDescription>
                ) : null}
                {item.badge !== undefined && item.badge !== null && item.badge !== false ? (
                  <NavListItemBadge>
                    {item.badgeTone === "accent" &&
                    (typeof item.badge === "string" || typeof item.badge === "number") ? (
                      <Badge tone="accent">{item.badge}</Badge>
                    ) : (
                      item.badge
                    )}
                  </NavListItemBadge>
                ) : null}
                {item.meta !== undefined && item.meta !== null && item.meta !== false ? (
                  <NavListItemMeta>{item.meta}</NavListItemMeta>
                ) : null}
              </NavListItem>
            ))}
          </NavListList>
        </NavListGroup>
      ))}
    </NavList>
  );
}
