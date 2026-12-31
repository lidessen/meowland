import { h } from "meowjsx";
import { Button, Page, Text } from "meowtail";
import { Icon } from "meowtail/icons";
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
      brand={[<Icon name="box" size={18} />, <Text variant="label">Studio</Text>]}
      title="Overview"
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
        <ActivityList />
      </Page>
    </WorkbenchShell>
  );
}
