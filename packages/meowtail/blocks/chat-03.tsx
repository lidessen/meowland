import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import { MenuItem } from "meowtail";
import { Icon } from "meowtail/icons";
import { ConsoleShell } from "./console-shell";
import { TaskComposer, type ComposerChip } from "./task-composer";
import { IconSource } from "meowtail/icons";
import { Cpu, Folder } from "meowtail/icons/lucide";
import { agentsNow, navigation, tabs } from "./console-data";

/** A composer with a parent, one reference and execution choices; the host owns the draft. */
function ComposerExample() {
  const draft = signal("Split the settings sidebar into a reusable component. Follow @t-103 ");
  const project = signal("web"),
    runner = signal("auto"),
    model = signal("large"),
    effort = signal("high"),
    mode = signal("code"),
    approval = signal("commands"),
    priority = signal("p1");
  const parent = signal("t-101");
  const references = signal(["t-103"]);
  const chips = derived((): ComposerChip[] => [
    ...(parent.value
      ? [
          {
            id: "parent",
            label: `Subtask of ${parent.value}`,
            removeLabel: "Clear parent task",
            onRemove: () => {
              parent.value = "";
            },
          },
        ]
      : []),
    ...references.value.map((id) => ({
      id,
      label: `@${id}`,
      removeLabel: `Remove reference ${id}`,
      onRemove: () => {
        references.value = references.value.filter((value) => value !== id);
      },
    })),
  ]);
  const options = (values: string[]) =>
    values.map((value) => ({ value, label: value === "auto" ? "Auto" : value }));
  return (
    <TaskComposer
      heading={derived(() =>
        parent.value ? `Add a subtask to ${parent.value}` : "New task in web",
      )}
      lead="Describe the outcome; the agent plans the steps. Use @ to reference another task."
      inputLabel="Task description"
      placeholder="Describe the task…"
      value={draft}
      onValueChange={(value) => {
        draft.value = value;
      }}
      chips={chips}
      choices={[
        {
          id: "project",
          label: "Project",
          icon: <IconSource source={Folder} size={14} />,
          options: options(["web", "core", "cli"]),
          value: project,
          onValueChange: (value) => {
            project.value = value;
          },
          searchable: true,
          searchPlaceholder: "Find a project",
        },
        {
          id: "model",
          label: "Model",
          icon: <IconSource source={Cpu} size={14} />,
          options: [
            { value: "auto", label: "Auto", description: "The runner picks per task" },
            {
              value: "large",
              label: "Large",
              description: "Best for multi-file changes",
              group: "claude",
            },
            {
              value: "fast",
              label: "Fast",
              description: "Quick edits and reviews",
              group: "claude",
            },
            {
              value: "codex",
              label: "Codex",
              description: "Long-running refactors",
              group: "codex",
            },
          ],
          value: model,
          onValueChange: (value) => {
            model.value = value;
          },
        },
        {
          id: "effort",
          label: "Effort",
          placement: "options",
          description: "How long the agent may think before it acts.",
          options: options(["low", "medium", "high"]).map((option) => ({
            ...option,
            label: option.label[0]!.toUpperCase() + option.label.slice(1),
          })),
          value: effort,
          defaultValue: "medium",
          summary: (label) => `${label} effort`,
          onValueChange: (value) => {
            effort.value = value;
          },
        },
        {
          id: "mode",
          label: "Mode",
          placement: "options",
          description: "Ask answers without changing files; Code edits and runs checks.",
          options: [
            { value: "code", label: "Code" },
            { value: "ask", label: "Ask" },
          ],
          value: mode,
          defaultValue: "code",
          summary: (label) => label,
          onValueChange: (value) => {
            mode.value = value;
          },
        },
        {
          id: "approval",
          label: "Approval",
          placement: "options",
          description: "When the agent stops for you before acting.",
          options: [
            { value: "edits", label: "Before edits" },
            { value: "commands", label: "Before commands" },
            { value: "never", label: "Never" },
          ],
          value: approval,
          defaultValue: "commands",
          summary: (label) => `Approve ${label.toLowerCase()}`,
          onValueChange: (value) => {
            approval.value = value;
          },
        },
        {
          id: "runner",
          label: "Runner",
          placement: "options",
          icon: <Icon name="terminal" size={14} />,
          options: options(["auto", "claude", "codex", "cursor"]),
          value: runner,
          defaultValue: "auto",
          summary: (label) => `On ${label}`,
          onValueChange: (value) => {
            runner.value = value;
          },
        },
        {
          id: "priority",
          label: "Priority",
          placement: "options",
          options: [
            { value: "normal", label: "Normal" },
            { value: "p0", label: "P0" },
            { value: "p1", label: "P1" },
            { value: "p2", label: "P2" },
          ],
          value: priority,
          defaultValue: "normal",
          summary: (label) => label,
          onValueChange: (value) => {
            priority.value = value;
          },
        },
      ]}
      more={{ label: "More creation options", items: <MenuItem>Save as draft</MenuItem> }}
      submitLabel="Create & run"
      hint="Enter to create & run · Shift+Enter for a new line"
      triggers={[
        {
          char: "@",
          label: "Tasks",
          emptyMessage: "No matching task",
          suggest: (query: string) =>
            [
              { id: "t-103", label: "Audit color contrast in dark mode", meta: "t-103" },
              { id: "t-107", label: "Investigate memory growth", meta: "t-107" },
            ].filter((item) => `${item.id} ${item.label}`.toLowerCase().includes(query)),
          onAccept: (suggestion: { id: string }) => {
            references.value = [...new Set([...references.value, suggestion.id])];
          },
        },
      ]}
      onSubmit={() => {
        draft.value = "";
      }}
      starters={[
        {
          label: "Fix a failing test",
          description: "Find the cause, fix it, rerun the suite",
          text: "Find why the failing test fails and fix it. ",
        },
        {
          label: "Review a change",
          description: "Check the diff against its acceptance criteria",
          text: "Review the latest change against its task. ",
        },
        {
          label: "Write docs",
          description: "Describe the module's public behavior",
          text: "Document the module's public behavior. ",
        },
      ]}
    />
  );
}

export function ComposerPage() {
  return (
    <ConsoleShell
      workspace="Workcells"
      navigationLabel="Console"
      onCommand={() => {}}
      navigation={navigation}
      tabs={tabs}
      activeId="tasks"
      title="New task"
      footer={agentsNow}
    >
      <ComposerExample />
    </ConsoleShell>
  );
}
