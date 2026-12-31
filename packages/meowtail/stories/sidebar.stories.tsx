import { NavigationData } from "../blocks/navigation-data";
import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  CommandTrigger,
  Inline,
  Sidebar,
  SidebarFooter,
  SidebarHeader,
  SidebarSearch,
  StatusDot,
  Text,
  Button,
} from "meowtail";
import { Icon } from "meowtail/icons";

export const SidebarStory = defineStory({
  id: "sidebar",
  title: "Sidebar · Workspace navigation with a pinned footer",
  group: "Navigation",
  groupOrder: 20,
  component: "Sidebar",
  variant: "Header, search, groups and footer",
  description:
    "A sidebar on the canvas: the workspace row, a command trigger, a SidebarContent whose Inbox count asks for attention, and a status card pinned at the bottom while the list scrolls. On its own it always renders; wrap it in a SidebarProvider for collapsing and the narrow-screen drawer.",
  covers: [
    "header",
    "search",
    "scrolling body",
    "pinned footer",
    "SidebarContent badgeTone accent",
  ],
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
      <Sidebar aria-label="Workspace">
        <SidebarHeader>
          <Icon name="box" size={18} />
          <Text variant="label">Workcells</Text>
          <Button
            variant="quiet"
            size="icon-small"
            aria-label="New task"
            style={{ marginInlineStart: "auto" }}
          >
            <Icon name="plus" size={16} />
          </Button>
        </SidebarHeader>
        <SidebarSearch>
          <CommandTrigger shortcut="mod+k">Search or run a command</CommandTrigger>
        </SidebarSearch>
        <NavigationData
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
                  badgeTone: "accent",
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
        <SidebarFooter>
          <Inline gap="group" align="center">
            <StatusDot status="success" halo />
            <Text variant="caption">2 agents working · daemon up 3h</Text>
          </Inline>
        </SidebarFooter>
      </Sidebar>
    </div>
  ),
});
