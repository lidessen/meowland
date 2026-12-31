import { NavigationData } from "../blocks/navigation-data";
import { h } from "meowjsx";
import { mapSignal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  AppBar,
  AppBarActions,
  AppBarIdentity,
  AppBarTitle,
  PageFrame,
  PageFrameHeader,
  Sidebar,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
  Text,
} from "meowtail";
import { Icon } from "meowtail/icons";

const navigation = [
  {
    items: [
      { id: "inbox", label: "Inbox", href: "#inbox", icon: <Icon name="message-square" /> },
      { id: "tasks", label: "Tasks", href: "#tasks", icon: <Icon name="list-checks" /> },
      { id: "runs", label: "Runs", href: "#runs", icon: <Icon name="history" /> },
    ],
  },
] as const;

function Shell(props: { title: string }) {
  return (
    <SidebarProvider>
      <Sidebar aria-label="Workspace">
        <SidebarHeader>
          <Icon name="box" size={18} />
          <Text variant="label">Workcells</Text>
        </SidebarHeader>
        <NavigationData label="Workspace" activeId="tasks" groups={navigation} />
      </Sidebar>
      <SidebarInset>
        <PageFrame variant="workspace">
          <PageFrameHeader>
            <AppBar>
              <AppBarIdentity>
                <AppBarTitle>{props.title}</AppBarTitle>
              </AppBarIdentity>
              <AppBarActions>
                <SidebarTrigger />
              </AppBarActions>
            </AppBar>
          </PageFrameHeader>
          <Text variant="secondary">Pick a destination in the sidebar.</Text>
        </PageFrame>
      </SidebarInset>
    </SidebarProvider>
  );
}

const frame = {
  height: "min(420px, var(--workshop-story-height))",
  border: "1px solid var(--ui-line-edge)",
  borderRadius: "var(--ui-radius-card)",
  background: "var(--ui-surface-canvas)",
  overflow: "hidden",
};

export const SidebarProviderStory = defineStory({
  id: "sidebar-provider",
  title: "Sidebar Provider · Collapsible shell",
  group: "Navigation",
  groupOrder: 20,
  component: "SidebarProvider",
  variant: "A wide shell that collapses",
  description:
    "One Sidebar beside one SidebarInset. The trigger collapses the sidebar and the inset takes the space. The shell is wide here, so the sidebar stays inline.",
  covers: ["SidebarProvider", "SidebarInset", "SidebarTrigger", "collapsible offcanvas"],
  render: () => (
    <div style={frame}>
      <Shell title="Tasks" />
    </div>
  ),
});

export const SidebarProviderCompactStory = defineStory({
  id: "sidebar-provider-compact",
  title: "Sidebar Provider · Narrow shell with a drawer",
  group: "Navigation",
  groupOrder: 20,
  component: "SidebarProvider",
  variant: "A narrow shell presents the sidebar as a drawer",
  description:
    "The provider is narrower than the theme's breakpoint, whatever the viewport, so the same sidebar opens as a modal drawer behind the trigger. Choosing a destination closes it.",
  covers: ["compact drawer", "item-press", "focus return to the trigger"],
  render: () => (
    <div style={{ ...frame, width: "min(100%, 380px)" }}>
      <Shell title="Tasks" />
    </div>
  ),
});

export const SidebarProviderHostLayoutStory = defineStory({
  id: "sidebar-provider-host-layout",
  title: "Sidebar Provider · Narrow navigation owned by the host",
  group: "Navigation",
  groupOrder: 20,
  component: "SidebarProvider",
  variant: "compactLayout none with a host tab bar",
  description:
    'With compactLayout="none" a narrow shell hides the sidebar and renders no drawer. The host binds its own navigation to the shell state, here a bar after the content inside SidebarInset.',
  covers: ["compactLayout none", "SidebarInset render state", "collapsible none"],
  render: () => (
    <div style={{ ...frame, width: "min(100%, 380px)" }}>
      <SidebarProvider compactLayout="none">
        <Sidebar aria-label="Workspace" collapsible="none">
          <SidebarHeader>
            <Text variant="label">Workcells</Text>
          </SidebarHeader>
          <NavigationData label="Workspace" activeId="tasks" groups={navigation} />
        </Sidebar>
        <SidebarInset
          render={(bindings, state) => (
            <main {...bindings}>
              {bindings.children}
              <div hidden={mapSignal(state.compact, (compact) => !compact)}>
                <NavigationData
                  label="Tabs"
                  layout="bar"
                  activeId="tasks"
                  groups={[{ items: navigation[0].items }]}
                />
              </div>
            </main>
          )}
        >
          <PageFrame variant="workspace">
            <Text variant="secondary">
              The tab bar replaces the sidebar when the shell is narrow.
            </Text>
          </PageFrame>
        </SidebarInset>
      </SidebarProvider>
    </div>
  ),
});
