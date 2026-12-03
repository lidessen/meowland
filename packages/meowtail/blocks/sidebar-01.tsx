import { h } from "meowjsx";
import {
  Button,
  Icon,
  Page,
  PageHeader,
  PageHeaderActions,
  PageHeaderCopy,
  PageHeaderDescription,
  PageHeaderTitle,
  Text,
} from "meowtail";
import { WorkbenchShell } from "./workbench-shell";
import { ActivityList } from "./activity-list";

const workbenchNavigation = [
  {
    id: "main",
    items: [
      { id: "overview", label: "Overview", icon: <Icon name="gauge" /> },
      {
        id: "projects",
        label: "Projects",
        icon: <Icon name="folder" />,
        badge: "6",
      },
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

export function WorkbenchOverview() {
  return (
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
    >
      <Page width="full">
        <PageHeader>
          <PageHeaderCopy>
            <PageHeaderTitle>Overview</PageHeaderTitle>
            <PageHeaderDescription>What your team is working on this week.</PageHeaderDescription>
          </PageHeaderCopy>
          <PageHeaderActions>
            <Button size="small" variant="quiet">
              <Icon name="refresh-cw" size={14} />
              Refresh
            </Button>
          </PageHeaderActions>
        </PageHeader>
        <ActivityList />
      </Page>
    </WorkbenchShell>
  );
}
