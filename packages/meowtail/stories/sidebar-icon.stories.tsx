import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  AppBar,
  AppBarActions,
  AppBarIdentity,
  AppBarTitle,
  Avatar,
  Badge,
  CommandTrigger,
  Kbd,
  PageFrame,
  PageFrameHeader,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuDescription,
  SidebarMenuIcon,
  SidebarMenuItem,
  SidebarMenuLabel,
  SidebarMenuMeta,
  SidebarProvider,
  SidebarSearch,
  SidebarTrigger,
  Text,
} from "meowtail";
import { Icon, type IconName } from "meowtail/icons";

const frame = {
  height: "min(480px, var(--workshop-story-height))",
  border: "1px solid var(--ui-line-edge)",
  borderRadius: "var(--ui-radius-card)",
  background: "var(--ui-surface-canvas)",
  overflow: "hidden",
};

const groups: readonly {
  label: string;
  shortcut?: string;
  items: readonly {
    id: string;
    label: string;
    icon: IconName;
    description?: string;
    badge?: { text: string; tone: "accent" | "warning" };
    meta?: string;
  }[];
}[] = [
  {
    label: "Workspace",
    shortcut: "G",
    items: [
      { id: "overview", label: "Overview", icon: "gauge" },
      {
        id: "orders",
        label: "Orders",
        icon: "list-checks",
        description: "Open and packed",
        badge: { text: "12", tone: "accent" },
        meta: "Today",
      },
      { id: "products", label: "Products", icon: "box" },
    ],
  },
  {
    label: "Insight",
    items: [
      {
        id: "reports",
        label: "Reports",
        icon: "notebook-tabs",
        badge: { text: "Review needed", tone: "warning" },
      },
      { id: "settings", label: "Settings", icon: "settings" },
    ],
  },
];

function Shell(props: { defaultOpen: boolean }) {
  return (
    <SidebarProvider defaultOpen={props.defaultOpen}>
      <Sidebar aria-label="Workspace" collapsible="icon">
        <SidebarHeader>
          <Icon name="box" size={18} />
          <Text variant="label">Northwind</Text>
        </SidebarHeader>
        <SidebarSearch>
          <CommandTrigger shortcut="mod+k">Search</CommandTrigger>
        </SidebarSearch>
        <SidebarContent aria-label="Destinations">
          {groups.map((group) => (
            <SidebarGroup>
              <SidebarGroupLabel>
                {group.label}
                {group.shortcut ? <Kbd keys={[group.shortcut]} /> : null}
              </SidebarGroupLabel>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      current={item.id === "products"}
                      render={(bindings) => <a {...bindings} href={`#${item.id}`} />}
                    >
                      <SidebarMenuIcon>
                        <Icon name={item.icon} />
                      </SidebarMenuIcon>
                      <SidebarMenuLabel>{item.label}</SidebarMenuLabel>
                      {item.description ? (
                        <SidebarMenuDescription>{item.description}</SidebarMenuDescription>
                      ) : null}
                      {item.badge ? (
                        <SidebarMenuBadge>
                          <Badge tone={item.badge.tone}>{item.badge.text}</Badge>
                        </SidebarMenuBadge>
                      ) : null}
                      {item.meta ? <SidebarMenuMeta>{item.meta}</SidebarMenuMeta> : null}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>
          ))}
        </SidebarContent>
        <SidebarFooter>
          <Avatar name="Maya Ortiz" />
          <Text variant="secondary">Maya Ortiz</Text>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <PageFrame variant="workspace">
          <PageFrameHeader>
            <AppBar>
              <SidebarTrigger />
              <AppBarIdentity>
                <AppBarTitle>Products</AppBarTitle>
              </AppBarIdentity>
              <AppBarActions />
            </AppBar>
          </PageFrameHeader>
          <Text variant="secondary">The trigger expands and collapses the sidebar.</Text>
        </PageFrame>
      </SidebarInset>
    </SidebarProvider>
  );
}

export const SidebarIconStory = defineStory({
  id: "sidebar-icon",
  title: "Sidebar · Collapsed to an icon rail",
  group: "Navigation",
  groupOrder: 20,
  component: "Sidebar",
  variant: 'collapsible="icon", collapsed',
  description:
    "A sidebar collapsed to its column of icons. Each item keeps its name and shows its label in a tooltip on hover and keyboard focus, a badge shrinks to a dot on the icon, and the header and footer keep only their icon or avatar. Group titles, descriptions, meta and the search are hidden.",
  covers: [
    "collapsible icon",
    "tooltip with the label",
    "badge as a dot",
    "header and footer reduced to the icon",
  ],
  render: () => (
    <div style={frame}>
      <Shell defaultOpen={false} />
    </div>
  ),
});

export const SidebarIconExpandedStory = defineStory({
  id: "sidebar-icon-expanded",
  title: "Sidebar · Icon rail expanded",
  group: "Navigation",
  groupOrder: 20,
  component: "Sidebar",
  variant: 'collapsible="icon", expanded',
  description:
    "The same sidebar while it is open: the full list with group titles, descriptions, counts and meta. The trigger collapses it to the icon rail.",
  covers: ["collapsible icon", "expanded presentation", "SidebarTrigger"],
  render: () => (
    <div style={frame}>
      <Shell defaultOpen />
    </div>
  ),
});

export const SidebarIconCompactStory = defineStory({
  id: "sidebar-icon-compact",
  title: "Sidebar · Icon rail in a narrow shell",
  group: "Navigation",
  groupOrder: 20,
  component: "Sidebar",
  variant: "A narrow shell opens the full sidebar in a drawer",
  description:
    "In a narrow shell the icon sidebar is not an icon column: the same sidebar opens fully expanded in the modal drawer behind the trigger.",
  covers: ["collapsible icon", "compact drawer", "expanded in the drawer"],
  render: () => (
    <div style={{ ...frame, width: "min(100%, 380px)" }}>
      <Shell defaultOpen={false} />
    </div>
  ),
});
