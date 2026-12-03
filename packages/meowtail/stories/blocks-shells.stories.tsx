import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { BlockFrame } from "./block-frame";
import { WorkbenchOverview } from "../blocks/sidebar-01";
import { ConsoleHome } from "../blocks/sidebar-04";
import { MaintenanceRequests } from "../blocks/list-detail-01";
import { AuthenticationGuide } from "../blocks/docs-01";

export const WorkbenchShellBlockStory = defineStory({
  id: "block-sidebar-01",
  title: "Workbench With Grouped Navigation · Overview page",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Grouped navigation and a main region",
  description:
    "WorkbenchShell: an app bar with a sidebar trigger, status and actions, grouped navigation in a sidebar that opens as a drawer when narrow, and a main region the host fills.",
  covers: [
    "WorkbenchShell",
    "SidebarProvider",
    "Sidebar",
    "SidebarTrigger",
    "NavigationData",
    "AppBar",
  ],
  render: () => (
    <BlockFrame>
      <WorkbenchOverview />
    </BlockFrame>
  ),
});

export const ConsoleFrameBlockStory = defineStory({
  id: "block-sidebar-04",
  title: "Console Frame · Sidebar and inset panel",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Sidebar on the canvas, content on an inset panel",
  description:
    "ConsoleShell: a labelled sidebar with a command trigger and a pinned footer, the content on one inset panel and a tab bar on a phone.",
  covers: ["ConsoleShell", "Sidebar", "PageFrame inset", "NavigationData bar"],
  render: () => (
    <BlockFrame>
      <ConsoleHome />
    </BlockFrame>
  ),
});

export const ListAndDetailBlockStory = defineStory({
  id: "block-list-detail-01",
  title: "Searchable List With Detail · Maintenance requests",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Search, a list and the open record",
  description:
    "ListAndDetail: a search field above grouped records beside the open record's heading, properties, body and actions. When narrow, the list and the record take turns with a back control.",
  covers: ["ListAndDetail", "NavigationData", "SearchInput", "Grid", "Section", "MetaRow"],
  render: () => (
    <BlockFrame>
      <MaintenanceRequests />
    </BlockFrame>
  ),
});

export const DocsShellBlockStory = defineStory({
  id: "block-docs-01",
  title: "Documentation Layout · Guide page with outline",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Navigation, content and outline",
  description:
    "DocsShell: a site bar, navigation in a sidebar that opens as a drawer when narrow, one page of content and an outline of its sections beside the content or above it.",
  covers: [
    "DocsShell",
    "SidebarProvider",
    "RegionLayout",
    "NavigationData",
    "PageHeader",
    "Section",
  ],
  render: () => (
    <BlockFrame>
      <AuthenticationGuide />
    </BlockFrame>
  ),
});
