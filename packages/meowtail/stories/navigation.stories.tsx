import { h } from "meowjsx";
import { signal, mapSignal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import { Badge, SidebarMenuButton, Stack } from "meowtail";
import { Icon } from "meowtail/icons";
import { SidebarMenuIcon, SidebarMenuLabel, SidebarMenuBadge } from "meowtail";

export const NavigationItemsStory = defineStory({
  id: "navigation-cards",
  title: "Sidebar Menu Button · Selected, disabled, and long labels",
  group: "Navigation",
  groupOrder: 20,
  component: "SidebarMenuButton",
  variant: "Item states",
  description: "Selection is driven by local gallery props; no business page is switched.",
  render() {
    const active = signal("first");
    return (
      <Stack>
        {mapSignal(active, (value) => (
          <SidebarMenuButton
            onClick={() => {
              active.value = "first";
            }}
            current={value === "first"}
          >
            <SidebarMenuIcon>{<Icon name="file" />}</SidebarMenuIcon>
            <SidebarMenuLabel>{"Sample item"}</SidebarMenuLabel>
            <SidebarMenuBadge>{<Badge size="small">3</Badge>}</SidebarMenuBadge>
          </SidebarMenuButton>
        ))}
        {mapSignal(active, (value) => (
          <SidebarMenuButton
            onClick={() => {
              active.value = "second";
            }}
            current={value === "second"}
          >
            <SidebarMenuLabel>
              {"A longer navigation item label to observe wrapping behavior"}
            </SidebarMenuLabel>
          </SidebarMenuButton>
        ))}
        <SidebarMenuButton disabled>
          <SidebarMenuIcon>{<Icon name="folder" />}</SidebarMenuIcon>
          <SidebarMenuLabel>{"Disabled item"}</SidebarMenuLabel>
        </SidebarMenuButton>
      </Stack>
    );
  },
});

export const FileNavigationStory = defineStory({
  id: "navigation-file-metadata",
  title: "Sidebar Menu Button · Long file names and metadata",
  group: "Navigation",
  groupOrder: 20,
  component: "SidebarMenuButton",
  variant: "Limited outline width",
  description:
    "File names wrap naturally and sizes keep their own position; selected and disabled states use the same navigation component.",
  render() {
    const selected = signal("long");
    return (
      <Stack style={{ width: "min(100%, 240px)" }} gap="group">
        <SidebarMenuButton
          onClick={() => {
            selected.value = "long";
          }}
          current={mapSignal(selected, (value) => value === "long")}
        >
          <SidebarMenuIcon>{<Icon name="file" />}</SidebarMenuIcon>
          <SidebarMenuLabel>
            {"long-component-layout-review-and-source-reference.test.tsx"}
          </SidebarMenuLabel>
          <SidebarMenuBadge>{"24.5 KB"}</SidebarMenuBadge>
        </SidebarMenuButton>
        <SidebarMenuButton
          onClick={() => {
            selected.value = "readme";
          }}
          current={mapSignal(selected, (value) => value === "readme")}
        >
          <SidebarMenuIcon>{<Icon name="file" />}</SidebarMenuIcon>
          <SidebarMenuLabel>{"README.md"}</SidebarMenuLabel>
          <SidebarMenuBadge>{"1.2 KB"}</SidebarMenuBadge>
        </SidebarMenuButton>
        <SidebarMenuButton disabled>
          <SidebarMenuLabel>
            {"unreadable-long-name-sample-file-with-unavailable-content.txt"}
          </SidebarMenuLabel>
          <SidebarMenuBadge>{"Unknown"}</SidebarMenuBadge>
        </SidebarMenuButton>
      </Stack>
    );
  },
});
