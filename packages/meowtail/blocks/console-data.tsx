import type { BlockNavigationGroup as SidebarGroup, BlockNavigationItem } from "./navigation-data";
import { h, type Child } from "meowjsx";
import { signal } from "meowjsx/signal";
import { Icon } from "meowtail/icons";
import { Inline, SegmentedControl, Stack, StatusDot, Text, Shimmer } from "meowtail";
import {
  SegmentedControlLabel,
  SegmentedControlList,
  SegmentedControlItem,
  SegmentedControlItemLabel,
  SegmentedControlItemCount,
} from "meowtail";
import { ConsoleShell } from "./console-shell";
import { PropertiesPanel, type ConsoleRecordGroup } from "./console-parts";

/* Example records from an agent console; the blocks take any host data of this shape. */
export const navigation: SidebarGroup[] = [
  {
    id: "work",
    items: [
      {
        id: "inbox",
        label: "Inbox",
        href: "#inbox",
        icon: <Icon name="message-square" />,
        badge: "3",
        badgeTone: "accent",
      },
      {
        id: "tasks",
        label: "Tasks",
        href: "#tasks",
        icon: <Icon name="list-checks" />,
        badge: "8",
      },
      { id: "runs", label: "Runs", href: "#runs", icon: <Icon name="history" />, badge: "4" },
      { id: "goals", label: "Goals", href: "#goals", icon: <Icon name="gauge" /> },
    ],
  },
  {
    id: "setup",
    label: "Setup",
    items: [
      {
        id: "cells",
        label: "Cells",
        href: "#cells",
        icon: <Icon name="terminal" />,
        badge: "3",
      },
      {
        id: "actions",
        label: "Actions",
        href: "#actions",
        icon: <Icon name="wrench" />,
        badge: "3",
      },
    ],
  },
  {
    id: "projects",
    label: "Projects",
    items: ["web", "core", "cli"].map((name) => ({
      id: `project-${name}`,
      label: name,
      href: `#project-${name}`,
      icon: <StatusDot status="unknown" />,
    })),
  },
];
export const tabs: BlockNavigationItem[] = [
  { id: "inbox", label: "Inbox", href: "#inbox", icon: <Icon name="message-square" /> },
  { id: "tasks", label: "Tasks", href: "#tasks", icon: <Icon name="list-checks" /> },
  { id: "runs", label: "Runs", href: "#runs", icon: <Icon name="history" /> },
  { id: "goals", label: "Goals", href: "#goals", icon: <Icon name="gauge" /> },
  { id: "cells", label: "Cells", href: "#cells", icon: <Icon name="terminal" /> },
];
export const agentsNow = (
  <Stack gap="group">
    <Inline gap="group" align="center">
      <StatusDot status="success" halo />
      <Text variant="label">2 agents working</Text>
    </Inline>
    <Shimmer text="Running bun test settings…" />
    <Text variant="caption">Daemon up 3h 12m</Text>
  </Stack>
);

export const taskGroups: ConsoleRecordGroup[] = [
  {
    label: "In progress",
    records: [
      {
        id: "t-101",
        title: "Redesign the settings page layout",
        state: "running",
        facts: ["t-101", "web"],
        age: "3m",
        tag: { label: "P1" },
      },
      {
        id: "t-102",
        title: "Split the sidebar into a reusable component",
        state: "pending",
        facts: ["t-102", "web"],
        depth: 1,
        age: "20m",
      },
      {
        id: "t-107",
        title: "Investigate memory growth in the plugin host",
        state: "running",
        facts: ["t-107", "core"],
        age: "1m",
        tag: { label: "P1" },
      },
    ],
  },
  {
    label: "Needs you",
    records: [
      {
        id: "t-105",
        title: "Fix flaky daemon restart test",
        state: "failed",
        facts: ["t-105", "cli"],
        age: "45m",
        tag: { label: "P0", tone: "danger" },
      },
      {
        id: "t-103",
        title: "Audit color contrast in dark mode",
        state: "blocked",
        facts: ["t-103", "web"],
        age: "1h",
      },
    ],
  },
  {
    label: "Pending",
    records: [
      {
        id: "t-108",
        title: "Document the Context path protocol",
        state: "pending",
        facts: ["t-108", "core"],
        age: "3h",
      },
    ],
  },
];

export const runSteps = [
  { id: "get", label: "task.get", summary: "t-101", state: "success", duration: "0.4s" },
  {
    id: "read",
    label: "resource.read",
    summary: "task://local/t-101/followups",
    state: "success",
    duration: "1.1s",
  },
  {
    id: "agent",
    label: "agent.interactive",
    summary: "herdr pane web/2",
    state: "running",
    duration: "3m 11s",
  },
  { id: "submit", label: "task.result.submit", state: "queued" },
] as const;

export const properties = (rows: readonly (readonly [string, Child])[]) => (
  <PropertiesPanel label="Properties" rows={rows} />
);

export function Filters(props: { options: readonly [string, string, number][]; value: string }) {
  const value = signal(props.value);
  return (
    <SegmentedControl
      value={value}
      onValueChange={(next) => {
        if (next !== null) {
          value.value = next;
        }
      }}
    >
      <SegmentedControlLabel>{"Filter"}</SegmentedControlLabel>
      <SegmentedControlList>
        {props.options
          .map(([id, label, n]) => ({ value: id, label, count: n }))
          .map((option) => (
            <SegmentedControlItem value={option.value}>
              <SegmentedControlItemLabel>
                {option.label}
                <SegmentedControlItemCount>{option.count}</SegmentedControlItemCount>
              </SegmentedControlItemLabel>
            </SegmentedControlItem>
          ))}
      </SegmentedControlList>
    </SegmentedControl>
  );
}

export const consoleShell = (activeId: string, title: string, children: Child) => (
  <ConsoleShell
    workspace="Workcells"
    navigationLabel="Console"
    onCommand={() => {}}
    navigation={navigation}
    tabs={tabs}
    activeId={activeId}
    title={title}
    footer={agentsNow}
  >
    {children}
  </ConsoleShell>
);
