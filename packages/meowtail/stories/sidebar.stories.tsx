import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  CommandTrigger,
  Icon,
  IconButton,
  Inline,
  NavList,
  Sidebar,
  StatusDot,
  Text,
} from "meowtail";

export const SidebarStory = defineStory({
  id: "sidebar",
  title: "Sidebar · Workspace navigation with a pinned footer",
  group: "Navigation",
  groupOrder: 20,
  component: "Sidebar",
  variant: "Header, search, groups and footer",
  description:
    "A sidebar on the canvas: the workspace row, a command trigger, a NavList whose Inbox count asks for attention, and a status card pinned at the bottom while the list scrolls. Routing and the narrow-screen layout stay with the host.",
  covers: ["header", "search", "scrolling body", "pinned footer", "NavList badgeTone attention"],
  render: () => (
    <div
      style={{
        height: "min(560px, var(--workshop-story-height))",
        width: "min(100%, 260px)",
        background: "var(--ui-surface-canvas)",
        border: "1px solid var(--ui-line-edge)",
        borderRadius: "var(--ui-radius-card)",
      }}
    >
      <Sidebar
        label="Workspace"
        header={[
          <Icon name="box" size={18} />,
          <Text variant="label">Workcells</Text>,
          <IconButton size="small" label="New task" style={{ marginInlineStart: "auto" }}>
            <Icon name="plus" size={16} />
          </IconButton>,
        ]}
        search={<CommandTrigger label="Search or run a command" shortcut={["⌘", "K"]} />}
        footer={
          <Inline gap="compact" align="center">
            <StatusDot state="success" halo />
            <Text variant="caption">2 agents working · daemon up 3h</Text>
          </Inline>
        }
      >
        <NavList
          label="Workspace"
          activeId="tasks"
          groups={[
            {
              items: [
                {
                  id: "inbox",
                  label: "Inbox",
                  href: "#inbox",
                  icon: <Icon name="message-square" />,
                  badge: "3",
                  badgeTone: "attention",
                },
                {
                  id: "tasks",
                  label: "Tasks",
                  href: "#tasks",
                  icon: <Icon name="list-checks" />,
                  badge: "8",
                },
                {
                  id: "runs",
                  label: "Runs",
                  href: "#runs",
                  icon: <Icon name="history" />,
                  badge: "4",
                },
              ],
            },
            {
              label: "Setup",
              items: [
                {
                  id: "cells",
                  label: "Cells",
                  href: "#cells",
                  icon: <Icon name="terminal" />,
                  badge: "3",
                },
                { id: "actions", label: "Actions", href: "#actions", icon: <Icon name="wrench" /> },
              ],
            },
          ]}
        />
      </Sidebar>
    </div>
  ),
});
