import { h } from "meowjsx";
import { mapSignal, signal } from "meowjsx/signal";
import { Button, Inline, Badge } from "meowtail";
import { Icon } from "meowtail/icons";
import { ConsoleShell } from "./console-shell";
import { TaskWorkbench } from "./task-workbench";
import { AcceptancePlan, AgentRun, FollowUp, RecordDocument, StateMark } from "./console-parts";
import {
  Filters,
  agentsNow,
  navigation,
  properties,
  runSteps,
  tabs,
  taskGroups,
} from "./console-data";

export function TasksPage() {
  const selected = signal(taskGroups[0]!.records[0]!);
  const open = signal(true);
  return (
    <ConsoleShell
      workspace="Workcells"
      navigationLabel="Console"
      onCommand={() => {}}
      navigation={navigation}
      tabs={tabs}
      activeId="tasks"
      title="Tasks"
      actions={[
        <Button size="small" variant="solid">
          <Icon name="plus" size={14} />
          New task
        </Button>,
      ]}
      footer={agentsNow}
    >
      <TaskWorkbench
        listLabel="Tasks"
        searchLabel="Search tasks"
        groups={taskGroups}
        selectedId={mapSignal(selected, (record) => record.id)}
        open={open}
        onSelect={(record) => {
          if (selected.value.id !== record.id) selected.value = record;
          open.value = true;
        }}
        onBack={() => {
          open.value = false;
        }}
        backLabel="Tasks"
        filters={
          <Filters
            value="active"
            options={[
              ["active", "Active", 4],
              ["needs", "Needs you", 2],
              ["all", "All", 8],
              ["done", "Done", 1],
            ]}
          />
        }
        detail={mapSignal(selected, (record) =>
          record.id === "t-101" ? (
            <RecordDocument
              crumbs={["web", "t-101"]}
              title="Redesign the settings page layout"
              state="running"
              stateLabel="In progress"
              lead="Move settings into grouped sections with a sticky sidebar. Keep keyboard navigation working."
              footer={<FollowUp placeholder="Send a follow-up to the agent…" agent="claude" />}
            >
              <AcceptancePlan
                title="Done when · 0 of 3 verified"
                entries={[
                  {
                    id: "a",
                    label: "Sections are grouped by concern",
                    state: "open",
                    claim: "done",
                  },
                  {
                    id: "b",
                    label: "Keyboard navigation reaches every control",
                    state: "checking",
                  },
                  { id: "c", label: "Dark mode matches the shared theme", state: "open" },
                ]}
              />
              <AgentRun
                title="Agent run run-7f3a"
                facts="claude · cell-claude-1 · 3m 11s"
                steps={runSteps}
                live={[
                  "edited src/settings/layout.tsx +84 −31",
                  "✓ bun test settings · 12 passed",
                  "checking keyboard navigation…",
                ]}
              />
            </RecordDocument>
          ) : (
            <RecordDocument
              crumbs={record.facts}
              title={record.title}
              state={record.state}
              stateLabel={record.state}
              footer={<FollowUp placeholder="Send a follow-up to the agent…" />}
            />
          ),
        )}
        properties={mapSignal(selected, (record) =>
          record.id === "t-101"
            ? properties([
                [
                  "Status",
                  <Inline gap="group" align="center">
                    <StateMark state="running" />
                    In progress
                  </Inline>,
                ],
                ["Priority", <Badge>P1</Badge>],
                ["Project", "web"],
                [
                  "Agent",
                  <Inline gap="group" align="center">
                    <Icon name="terminal" size={14} />
                    claude
                  </Inline>,
                ],
                ["Run", "run-7f3a"],
                [
                  "Labels",
                  <Inline gap="group">
                    <Badge>ui</Badge>
                    <Badge>design</Badge>
                  </Inline>,
                ],
                ["Updated", "3 min ago"],
              ])
            : properties([
                ["Status", record.state],
                ["Project", record.facts[1] ?? ""],
                ...(record.tag ? [["Priority", record.tag.label] as const] : []),
                ...(record.age ? [["Updated", record.age] as const] : []),
              ]),
        )}
      />
    </ConsoleShell>
  );
}
