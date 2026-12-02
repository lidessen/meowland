import { h } from "meowjsx";
import { Button } from "meowtail";
import { ConsoleShell } from "./console-shell";
import { ResourceList } from "./resource-list";
import { agentsNow, navigation, tabs } from "./console-data";

export function CellsPage() {
  return (
    <ConsoleShell
      workspace="Workcells"
      navigationLabel="Console"
      onCommand={() => {}}
      navigation={navigation}
      tabs={tabs}
      activeId="cells"
      title="Cells"
      footer={agentsNow}
    >
      <ResourceList
        label="Cells"
        actions={[
          <Button size="small" variant="quiet">
            Refresh all
          </Button>,
          <Button size="small" variant="outline">
            Add Cell
          </Button>,
        ]}
        entries={[
          {
            id: "c1",
            name: "cell-claude-1",
            tags: ["claude", "subscription"],
            state: "success",
            stateLabel: "Ready",
            meters: [
              { label: "5-hour window", value: 42, max: 100, detail: "resets 18:00" },
              { label: "Weekly", value: 63, max: 100, detail: "resets Mon" },
            ],
            facts: ["Plan max", "Synced 3m ago"],
            actions: [
              <Button size="small" variant="quiet">
                Refresh
              </Button>,
            ],
          },
          {
            id: "c2",
            name: "cell-codex-1",
            tags: ["codex", "subscription"],
            state: "warning",
            stateLabel: "Needs login",
            facts: ["Personal account"],
            notices: [
              {
                tone: "warning",
                content: "Sign in on this machine: workcells auth login --id cell-codex-1",
              },
            ],
            actions: [
              <Button size="small" variant="quiet">
                Refresh
              </Button>,
            ],
          },
          {
            id: "c3",
            name: "cell-pi",
            tags: ["pi", "provider"],
            state: "warning",
            stateLabel: "Cooldown",
            meters: [{ label: "5-hour window", value: 91, max: 100, detail: "resets in 58m" }],
            facts: ["Provider crabbro", "Balance $12.40"],
            notices: [
              { tone: "info", content: "Cooling down until 15:23" },
              { tone: "danger", content: "Rate limited by provider" },
            ],
            actions: [
              <Button size="small" variant="quiet">
                Refresh
              </Button>,
            ],
          },
        ]}
      />
    </ConsoleShell>
  );
}
