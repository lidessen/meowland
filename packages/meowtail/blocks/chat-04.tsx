import { h } from "meowjsx";
import { Button, Inline } from "meowtail";
import { ConsoleShell } from "./console-shell";
import { RunDetail } from "./run-detail";
import { StateMark } from "./console-parts";
import { agentsNow, navigation, runSteps, tabs } from "./console-data";

export function RunPage() {
  return (
    <ConsoleShell
      workspace="Workcells"
      navigationLabel="Console"
      onCommand={() => {}}
      navigation={navigation}
      tabs={tabs}
      activeId="runs"
      title="run-7f3a"
      footer={agentsNow}
      actions={[
        <Button size="small" variant="outline">
          Copy ID
        </Button>,
        <Button size="small" variant="outline">
          Cancel
        </Button>,
        <Button size="small">Open terminal</Button>,
      ]}
    >
      <RunDetail
        stats={[
          {
            label: "Status",
            value: (
              <Inline gap="group" align="center">
                <StateMark state="running" />
                Running
              </Inline>
            ),
          },
          { label: "Duration", value: "3m 11s" },
          { label: "Agent", value: "claude", detail: "cell-claude-1" },
          { label: "Steps", value: "2 of 4" },
        ]}
        progress={{ label: "Steps done", value: 2, max: 4 }}
        runTitle="herdr-work · t-101"
        runFacts="Redesign the settings page layout"
        steps={runSteps}
        logTitle="agent.interactive"
        running
        log={[
          "read task://local/t-101 · 3 criteria",
          "attached claude to herdr pane web/2",
          "edit src/settings/layout.tsx +84 −31",
          "edit src/settings/nav.tsx +22 −4",
          "$ bun test settings",
          "✓ 12 passed in 1.8s",
          "checking keyboard navigation",
        ]}
      />
    </ConsoleShell>
  );
}
