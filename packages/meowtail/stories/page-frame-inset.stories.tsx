import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  AppBar,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Item,
  ItemLeading,
  ItemTitle,
  ItemDescription,
  ItemContent,
  ItemTrailing,
  PageFrame,
  Stack,
  StatusDot,
  Badge,
  AppBarIdentity,
  AppBarTitle,
  AppBarActions,
  PageFrameHeader,
} from "meowtail";
import { Icon } from "meowtail/icons";
import { ui } from "meowtail/theme";
import { NavigationData } from "../blocks/navigation-data";

const sidebar = (
  <NavigationData
    label="Console"
    activeId="tasks"
    groups={[
      {
        id: "work",
        label: "Work",
        items: [
          {
            id: "inbox",
            label: "Inbox",
            href: "#inbox",
            icon: <Icon name="message-square" />,
            meta: "3",
          },
          { id: "tasks", label: "Tasks", href: "#tasks", icon: <Icon name="list-checks" /> },
          { id: "runs", label: "Runs", href: "#runs", icon: <Icon name="terminal" /> },
        ],
      },
    ]}
  />
);

const rows = [
  ["Reproduce the flaky login test", "Running · 4 of 6 steps", "running"],
  ["Review the migration plan", "Waiting for review · 12 minutes", "warning"],
  ["Update the changelog", "Done · yesterday", "success"],
] as const;

function Records() {
  return (
    <Stack gap="group">
      {rows.map(([title, description, state]) => (
        <Item render={(part) => <button {...part} type="button" />}>
          <ItemLeading>{<StatusDot status={state} />}</ItemLeading>
          <ItemContent>
            <ItemTitle>{title}</ItemTitle>
            <ItemDescription>{description}</ItemDescription>
          </ItemContent>
          <ItemTrailing>
            {<Badge>{state === "warning" ? "Needs you" : "Agent"}</Badge>}
          </ItemTrailing>
        </Item>
      ))}
    </Stack>
  );
}

export const PageFrameInsetStory = defineStory({
  id: "page-frame-inset",
  title: "Page Frame · Inset panel on the canvas",
  group: "Pages and layout",
  groupOrder: 10,
  component: "PageFrame",
  variant: "Inset panel with a sidebar",
  description:
    "The inset variant keeps the sidebar and the header on the canvas and lifts the body onto one raised panel, rounded by the panel radius and outlined by a hairline. The sidebar sits on the canvas beside it.",
  covers: ["inset variant", "radius.panel", "sidebar on the canvas", "panel scroll owner"],
  render: () => (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "flex-start",
        background: "var(--ui-surface-canvas)",
        border: "1px solid var(--ui-line-edge)",
        borderRadius: "var(--ui-radius-card)",
      }}
    >
      <div style={{ flex: "1 1 180px", maxWidth: "240px", padding: "12px 4px 12px 12px" }}>
        {sidebar}
      </div>
      <div
        style={{
          flex: "100 1 320px",
          minWidth: 0,
          height: "min(600px, var(--workshop-story-height))",
        }}
      >
        <PageFrame variant="inset" scrollOwner="layout">
          <PageFrameHeader>
            <AppBar>
              <AppBarIdentity>
                <AppBarTitle>{"Tasks"}</AppBarTitle>
              </AppBarIdentity>
              <AppBarActions>
                {[
                  <Button size="small" variant="outline">
                    New task
                  </Button>,
                ]}
              </AppBarActions>
            </AppBar>
          </PageFrameHeader>

          <Stack gap="section" style={{ padding: "16px" }}>
            <Records />
            {Array.from({ length: 8 }, (_, index) => (
              <p>Panel content {index + 1}: the panel scrolls under its rounded edge.</p>
            ))}
          </Stack>
        </PageFrame>
      </div>
    </div>
  ),
});

function Region(props: { density: "comfortable" | "compact" }) {
  return (
    <section
      data-meowcss-scope=""
      data-option-meowtail-density={props.density}
      aria-label={`${props.density} density`}
      className={String(ui.surface.raised)}
      style={{ padding: "16px", flex: "1 1 320px", minWidth: 0 }}
    >
      <Stack gap="section">
        <strong>{props.density === "compact" ? "Compact" : "Comfortable"}</strong>
        <Input aria-label={`${props.density} search`} placeholder="Search tasks" />
        <Records />
        <Card>
          <CardHeader>
            <CardTitle>Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <Button>Save</Button>
          </CardContent>
        </Card>
      </Stack>
    </section>
  );
}

export const DensityStory = defineStory({
  id: "theme-density",
  title: "Theme Density · Comfortable and compact regions",
  group: "Composition examples",
  groupOrder: 110,
  description:
    "The density option resolves body size, control height and panel spacing for one region. The same markup renders in both regions; a host selects density on the theme root or on any scope, and overrides no token.",
  covers: ["density option", "control height", "body size", "region scope"],
  render: () => (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "16px" }}>
      <Region density="comfortable" />
      <Region density="compact" />
    </div>
  ),
});
