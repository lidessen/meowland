import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Icon,
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemHeading,
  ItemLine,
  ItemStatus,
  ItemTitle,
  Page,
  PageHeader,
  PageHeaderCopy,
  PageHeaderDescription,
  PageHeaderTitle,
  Stack,
  Status,
  Text,
} from "meowtail";
import { BlockFrame } from "./block-frame";
import { ConsoleShell } from "../blocks/console-shell";
import { DocsShell } from "../blocks/docs-shell";
import { ListAndDetail } from "../blocks/list-and-detail";
import { WorkbenchShell } from "../blocks/workbench-shell";

const workbenchNavigation = [
  {
    id: "main",
    items: [
      { id: "overview", label: "Overview", icon: <Icon name="gauge" /> },
      { id: "projects", label: "Projects", icon: <Icon name="folder" />, badge: "6" },
      {
        id: "reviews",
        label: "Reviews",
        icon: <Icon name="eye" />,
        badge: "2",
        badgeTone: "accent",
      },
    ],
  },
  {
    id: "team",
    label: "Team",
    items: [
      { id: "members", label: "Members", icon: <Icon name="user-round" /> },
      { id: "settings", label: "Settings", icon: <Icon name="settings" /> },
    ],
  },
] as const;

const activity = [
  ["Brand refresh", "Homepage mockups are ready for review.", "success", "Ready"],
  ["Spring campaign", "Two of five assets still need captions.", "running", "In progress"],
  ["Pricing page", "Waiting on legal sign-off for the new terms.", "queued", "Waiting"],
] as const;

function ActivityList() {
  return (
    <ItemGroup>
      {activity.map(([title, description, status, label]) => (
        <Item>
          <ItemLine>
            <ItemContent>
              <ItemHeading>
                <ItemTitle>{title}</ItemTitle>
              </ItemHeading>
              <ItemDescription>{description}</ItemDescription>
            </ItemContent>
            <ItemStatus>
              <Status status={status}>{label}</Status>
            </ItemStatus>
          </ItemLine>
        </Item>
      ))}
    </ItemGroup>
  );
}

export const WorkbenchShellBlockStory = defineStory({
  id: "block-sidebar-01",
  title: "Workbench With Grouped Navigation · Overview page",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Grouped navigation and a main region",
  description:
    "WorkbenchShell: an app bar with status and actions, a toolbar, grouped navigation and a main region the host fills.",
  covers: ["WorkbenchShell", "NavigationData", "AppBar", "PageFrameToolbar"],
  render: () => (
    <BlockFrame>
      <WorkbenchShell
        title="Studio"
        status={<Text variant="caption">3 projects need attention</Text>}
        actions={
          <Button size="small" variant="solid">
            <Icon name="plus" size={14} />
            New project
          </Button>
        }
        navigationLabel="Studio"
        navigation={workbenchNavigation}
        activeId="overview"
        toolbarLabel="Page actions"
        toolbar={
          <Button size="small" variant="quiet">
            <Icon name="refresh-cw" size={14} />
            Refresh
          </Button>
        }
      >
        <Page>
          <PageHeader>
            <PageHeaderCopy>
              <PageHeaderTitle>Overview</PageHeaderTitle>
              <PageHeaderDescription>What your team is working on this week.</PageHeaderDescription>
            </PageHeaderCopy>
          </PageHeader>
          <ActivityList />
        </Page>
      </WorkbenchShell>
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
      <ConsoleShell
        workspace="Northwind"
        navigationLabel="Workspace"
        onCommand={() => {}}
        navigation={[
          {
            id: "work",
            items: [
              { id: "home", label: "Home", href: "#home", icon: <Icon name="gauge" /> },
              {
                id: "orders",
                label: "Orders",
                href: "#orders",
                icon: <Icon name="list-checks" />,
                badge: "12",
              },
              {
                id: "customers",
                label: "Customers",
                href: "#customers",
                icon: <Icon name="user-round" />,
              },
            ],
          },
          {
            id: "setup",
            label: "Setup",
            items: [
              {
                id: "settings",
                label: "Settings",
                href: "#settings",
                icon: <Icon name="settings" />,
              },
            ],
          },
        ]}
        tabs={[
          { id: "home", label: "Home", href: "#home", icon: <Icon name="gauge" /> },
          { id: "orders", label: "Orders", href: "#orders", icon: <Icon name="list-checks" /> },
          {
            id: "customers",
            label: "Customers",
            href: "#customers",
            icon: <Icon name="user-round" />,
          },
          { id: "settings", label: "Settings", href: "#settings", icon: <Icon name="settings" /> },
        ]}
        activeId="home"
        title="Home"
        actions={[
          <Button size="small" variant="solid">
            <Icon name="plus" size={14} />
            New order
          </Button>,
        ]}
        footer={<Text variant="caption">Store open until 18:00</Text>}
      >
        <Stack gap="panel">
          <Card>
            <CardHeader>
              <CardTitle>Today</CardTitle>
              <Badge>12 orders</Badge>
            </CardHeader>
            <CardContent>
              <ActivityList />
            </CardContent>
          </Card>
        </Stack>
      </ConsoleShell>
    </BlockFrame>
  ),
});

const lists = [
  {
    id: "open",
    label: "Open",
    items: [
      {
        id: "a",
        label: "Replace the entrance door lock",
        description: "Building A · Reported Monday",
      },
      {
        id: "b",
        label: "Water stain on the second-floor ceiling",
        description: "Building B · Reported Tuesday",
      },
    ],
  },
  {
    id: "done",
    label: "Done",
    items: [
      { id: "c", label: "Repaint the stairwell", description: "Building A · Completed last week" },
    ],
  },
] as const;

export const ListAndDetailBlockStory = defineStory({
  id: "block-list-detail-01",
  title: "Searchable List With Detail · Maintenance requests",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Search, a list and the open record",
  description:
    "ListAndDetail: a search field above grouped records beside the open record's title, properties, body and actions.",
  covers: ["ListAndDetail", "NavigationData", "SearchInput", "DetailSection", "MetaRow"],
  render: () => {
    const active = signal("a");
    return (
      <BlockFrame>
        <ListAndDetail
          searchLabel="Search requests"
          listLabel="Requests"
          groups={lists}
          activeId={active}
          onSelect={(item) => {
            active.value = item.id;
          }}
          detailTitle="Replace the entrance door lock"
          metadata={[
            { icon: <Icon name="folder" size={14} />, label: "Building A" },
            { icon: <Icon name="timer" size={14} />, label: "Reported Monday" },
            { icon: <Icon name="user-round" size={14} />, label: "Assigned to Priya Nair" },
          ]}
          actions={[
            <Button variant="quiet">Reassign</Button>,
            <Button variant="solid">Mark as done</Button>,
          ]}
        >
          <Text>
            The key no longer turns smoothly and two tenants have reported being locked out. A
            locksmith is booked for Thursday morning.
          </Text>
        </ListAndDetail>
      </BlockFrame>
    );
  },
});

export const DocsShellBlockStory = defineStory({
  id: "block-docs-01",
  title: "Documentation Layout · Guide page with outline",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Navigation, content and outline",
  description:
    "DocsShell: a site bar, navigation groups, one page of content and an outline of its sections.",
  covers: ["DocsShell", "NavigationData", "PageHeader", "Section"],
  render: () => (
    <BlockFrame>
      <DocsShell
        siteTitle="Harbor Docs"
        navigationLabel="Guides"
        navigation={[
          {
            id: "start",
            label: "Getting started",
            items: [
              { id: "intro", label: "Introduction", href: "#intro" },
              { id: "install", label: "Installation", href: "#install" },
            ],
          },
          {
            id: "guides",
            label: "Guides",
            items: [
              { id: "auth", label: "Authentication", href: "#auth" },
              { id: "webhooks", label: "Webhooks", href: "#webhooks" },
            ],
          },
        ]}
        activeId="auth"
        title="Authentication"
        description="Sign requests with an API key, and rotate keys without downtime."
        sectionTitle="Create a key"
        outlineLabel="On this page"
        outline={[
          {
            items: [
              { id: "create", label: "Create a key", href: "#create" },
              { id: "rotate", label: "Rotate a key", href: "#rotate" },
              { id: "revoke", label: "Revoke a key", href: "#revoke" },
            ],
          },
        ]}
      >
        <Text>
          Open the dashboard, choose API keys and select Create key. Copy the secret straight away:
          it is shown once and stored only as a hash.
        </Text>
      </DocsShell>
    </BlockFrame>
  ),
});
