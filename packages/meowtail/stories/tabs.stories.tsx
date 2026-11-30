import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import { Tabs, TabsIndicator, TabsList, TabsTab, TabsPanel, Input, Stack } from "meowtail";
import { Measure } from "./specimen";

export const ProjectTabs = defineStory({
  id: "tabs",
  title: "Tabs · Project context",
  group: "Navigation",
  groupOrder: 20,
  component: "Tabs",
  variant: "Keyboard and controlled selection",
  description:
    "Arrow keys and Home / End move between enabled tabs and skip disabled items; input drafts survive leaving and coming back. The controlled example below shows a selection confirmed by the caller.",
  covers: ["Tabs", "keyboard", "disabled", "controlled"],
  render: () => {
    const selected = signal("overview");
    return (
      <Measure width="content">
        <Stack gap="panel">
          <Tabs id="project-tabs">
            <TabsList aria-label="Project views">
              <TabsIndicator />
              <TabsTab value="overview">Overview</TabsTab>
              <TabsTab value="locked" disabled>
                Permissions
              </TabsTab>
              <TabsTab value="notes">Work notes</TabsTab>
              <TabsTab value="files">Files</TabsTab>
            </TabsList>
            <TabsPanel value="overview">
              <p>Website redesign · Organizing the pages to deliver this week.</p>
            </TabsPanel>
            <TabsPanel value="locked">Admins only</TabsPanel>
            <TabsPanel value="notes">
              <Input aria-label="Work draft" placeholder="Write down what to do next" />
            </TabsPanel>
            <TabsPanel value="files">
              <p>design-notes.md · Local example file</p>
            </TabsPanel>
          </Tabs>
          <Tabs
            id="controlled-tabs"
            value={selected}
            onValueChange={(value: string) => {
              selected.value = value;
            }}
          >
            <TabsList aria-label="Controlled views">
              <TabsIndicator />
              <TabsTab value="overview">Summary</TabsTab>
              <TabsTab value="details">Details</TabsTab>
            </TabsList>
            <TabsPanel value="overview">
              <p>The caller stores the selection.</p>
            </TabsPanel>
            <TabsPanel value="details">
              <p>Switched to the detailed record.</p>
            </TabsPanel>
          </Tabs>
        </Stack>
      </Measure>
    );
  },
});
