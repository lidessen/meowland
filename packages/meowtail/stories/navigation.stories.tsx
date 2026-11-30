import { h } from "meowjsx";
import { signal, mapSignal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import { Badge, Icon, NavItem, Stack } from "meowtail";
import { NavItemIcon, NavItemLabel, NavItemBadge } from "meowtail";

export const NavigationItemsStory = defineStory({
  id: "navigation-cards",
  title: "Nav Item · Selected, disabled, and long labels",
  group: "Navigation",
  groupOrder: 20,
  component: "NavItem",
  variant: "Item states",
  description: "Selection is driven by local gallery props; no business page is switched.",
  render() {
    const active = signal("first");
    return (
      <Stack>
        {mapSignal(active, (value) => (
          <NavItem
            onClick={() => {
              active.value = "first";
            }}
            current={value === "first"}
          >
            <NavItemIcon>{<Icon name="file" />}</NavItemIcon>
            <NavItemLabel>{"Sample item"}</NavItemLabel>
            <NavItemBadge>{<Badge size="small">3</Badge>}</NavItemBadge>
          </NavItem>
        ))}
        {mapSignal(active, (value) => (
          <NavItem
            onClick={() => {
              active.value = "second";
            }}
            current={value === "second"}
          >
            <NavItemLabel>
              {"A longer navigation item label to observe wrapping behavior"}
            </NavItemLabel>
          </NavItem>
        ))}
        <NavItem disabled>
          <NavItemIcon>{<Icon name="folder" />}</NavItemIcon>
          <NavItemLabel>{"Disabled item"}</NavItemLabel>
        </NavItem>
      </Stack>
    );
  },
});

export const FileNavigationStory = defineStory({
  id: "navigation-file-metadata",
  title: "Nav Item · Long file names and metadata",
  group: "Navigation",
  groupOrder: 20,
  component: "NavItem",
  variant: "Limited outline width",
  description:
    "File names wrap naturally and sizes keep their own position; selected and disabled states use the same navigation component.",
  render() {
    const selected = signal("long");
    return (
      <Stack style={{ width: "min(100%, 240px)" }} gap="group">
        <NavItem
          onClick={() => {
            selected.value = "long";
          }}
          current={mapSignal(selected, (value) => value === "long")}
        >
          <NavItemIcon>{<Icon name="file" />}</NavItemIcon>
          <NavItemLabel>
            {"long-component-layout-review-and-source-reference.test.tsx"}
          </NavItemLabel>
          <NavItemBadge>{"24.5 KB"}</NavItemBadge>
        </NavItem>
        <NavItem
          onClick={() => {
            selected.value = "readme";
          }}
          current={mapSignal(selected, (value) => value === "readme")}
        >
          <NavItemIcon>{<Icon name="file" />}</NavItemIcon>
          <NavItemLabel>{"README.md"}</NavItemLabel>
          <NavItemBadge>{"1.2 KB"}</NavItemBadge>
        </NavItem>
        <NavItem disabled>
          <NavItemLabel>
            {"unreadable-long-name-sample-file-with-unavailable-content.txt"}
          </NavItemLabel>
          <NavItemBadge>{"Unknown"}</NavItemBadge>
        </NavItem>
      </Stack>
    );
  },
});
