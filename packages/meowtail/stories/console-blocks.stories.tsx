import { h, type Child } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Alert,
  Button,
  CodeBlock,
  Icon,
  Inline,
  SegmentedControl,
  Stack,
  StatusDot,
  Tag,
  Text,
  TextShimmer,
  type NavListGroup,
  type NavListItem,
} from "meowtail";
import { ConsoleShell } from "../registry/blocks/console-shell";
import { TaskWorkbench } from "../registry/blocks/task-workbench";
import { RunDetail } from "../registry/blocks/run-detail";
import { ResourceGrid } from "../registry/blocks/resource-grid";
import { AgentChat } from "../registry/blocks/agent-chat";
import { TaskComposer, type ComposerChip } from "../registry/blocks/task-composer";
import { IconSource } from "meowtail/icons";
import { Cpu, Folder } from "meowtail/icons/lucide";
import {
  AcceptancePlan,
  AgentRun,
  FollowUp,
  PropertiesPanel,
  RecordDocument,
  StateMark,
  type ConsoleRecordGroup,
} from "../registry/blocks/console-parts";

/* Example records from an agent console; the blocks take any host data of this shape. */
const navigation: NavListGroup[] = [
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
      icon: <StatusDot state="unknown" />,
    })),
  },
];
const tabs: NavListItem[] = [
  { id: "inbox", label: "Inbox", href: "#inbox", icon: <Icon name="message-square" /> },
  { id: "tasks", label: "Tasks", href: "#tasks", icon: <Icon name="list-checks" /> },
  { id: "runs", label: "Runs", href: "#runs", icon: <Icon name="history" /> },
  { id: "goals", label: "Goals", href: "#goals", icon: <Icon name="gauge" /> },
  { id: "cells", label: "Cells", href: "#cells", icon: <Icon name="terminal" /> },
];
const agentsNow = (
  <Stack gap="compact">
    <Inline gap="compact" align="center">
      <StatusDot state="success" halo />
      <Text variant="label">2 agents working</Text>
    </Inline>
    <TextShimmer text="Running bun test settings…" />
    <Text variant="caption">Daemon up 3h 12m</Text>
  </Stack>
);

function Frame(props: { children?: Child }) {
  return (
    <div
      style={{
        height: "min(780px, var(--workshop-story-height))",
        minHeight: 0,
        overflow: "auto",
        padding: "8px",
        background: "var(--ui-surface-canvas)",
        border: "1px solid var(--ui-line-edge)",
        borderRadius: "var(--ui-radius-card)",
      }}
    >
      {props.children}
    </div>
  );
}

const taskGroups: ConsoleRecordGroup[] = [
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

const runSteps = [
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

const properties = (rows: readonly (readonly [string, Child])[]) => (
  <PropertiesPanel label="Properties" rows={rows} />
);

function Filters(props: { options: readonly [string, string, number][]; value: string }) {
  const value = signal(props.value);
  return (
    <SegmentedControl
      label="Filter"
      value={value}
      onValueChange={(next: string) => {
        value.value = next;
      }}
      options={props.options.map(([id, label, n]) => ({ value: id, label, count: n }))}
    />
  );
}

export const ConsoleTasksBlockStory = defineStory({
  id: "console-block-tasks",
  title: "Console Blocks · Tasks",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Task list, document and properties",
  description:
    "ConsoleShell, TaskWorkbench and the console parts assembled into the task screen of an agent console, from public exports only. On a phone the list and the document take turns.",
  covers: [
    "ConsoleShell",
    "TaskWorkbench",
    "RecordList",
    "AcceptancePlan",
    "AgentRun",
    "FollowUp",
    "PropertiesPanel",
  ],
  render: () => (
    <Frame>
      <ConsoleShell
        workspace="Workcells"
        navigationLabel="Console"
        navigation={navigation}
        tabs={tabs}
        activeId="tasks"
        title="Tasks"
        actions={[
          <Button size="small" variant="primary">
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
          selectedId="t-101"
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
          detail={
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
          }
          properties={properties([
            [
              "Status",
              <Inline gap="compact" align="center">
                <StateMark state="running" />
                In progress
              </Inline>,
            ],
            ["Priority", <Tag>P1</Tag>],
            ["Project", "web"],
            [
              "Agent",
              <Inline gap="compact" align="center">
                <Icon name="terminal" size={14} />
                claude
              </Inline>,
            ],
            ["Run", "run-7f3a"],
            [
              "Labels",
              <Inline gap="compact">
                <Tag>ui</Tag>
                <Tag>design</Tag>
              </Inline>,
            ],
            ["Updated", "3 min ago"],
          ])}
        />
      </ConsoleShell>
    </Frame>
  ),
});

export const ConsoleInboxBlockStory = defineStory({
  id: "console-block-inbox",
  title: "Console Blocks · Inbox",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Decisions first, with the failed run open",
  description:
    "The same blocks as the task screen, grouped by what needs a decision; the open record leads with the failure and its next actions.",
  covers: ["ConsoleShell", "TaskWorkbench", "Alert with an excerpt", "AcceptancePlan", "FollowUp"],
  render: () => (
    <Frame>
      <ConsoleShell
        workspace="Workcells"
        navigationLabel="Console"
        navigation={navigation}
        tabs={tabs}
        activeId="inbox"
        title="Inbox"
        footer={agentsNow}
      >
        <TaskWorkbench
          listLabel="Inbox"
          searchLabel="Search inbox"
          backLabel="Inbox"
          selectedId="t-105"
          groups={[
            {
              label: "Needs a decision",
              records: [
                {
                  id: "t-105",
                  title: "Fix flaky daemon restart test",
                  state: "failed",
                  facts: ["Run failed", "test suite timed out"],
                  age: "45m",
                },
                {
                  id: "t-109",
                  title: "Add JSON output to task list",
                  state: "review",
                  facts: ["Result ready for your review"],
                  age: "12m",
                },
                {
                  id: "t-103",
                  title: "Audit color contrast in dark mode",
                  state: "blocked",
                  facts: ["Blocked", "waiting for the palette"],
                  age: "1h",
                },
              ],
            },
            {
              label: "Earlier",
              records: [
                {
                  id: "t-104",
                  title: "Add --dry-run to the CLI",
                  state: "done",
                  facts: ["You accepted the result"],
                  age: "1d",
                },
              ],
            },
          ]}
          detail={
            <RecordDocument
              crumbs={["cli", "t-105"]}
              title="Fix flaky daemon restart test"
              state="failed"
              stateLabel="Failed"
              notice={
                <Alert tone="danger" title="The agent stopped at agent.interactive">
                  <CodeBlock
                    language="shell"
                    code={
                      "$ go test ./internal/daemon -run TestRestart -count=50\n--- FAIL: TestRestart (600.02s)\npanic: test timed out after 10m0s"
                    }
                  />
                </Alert>
              }
              actions={[
                <Button size="small">Retry run</Button>,
                <Button size="small" variant="outline">
                  Send follow-up
                </Button>,
                <Button size="small" variant="quiet">
                  Open run
                </Button>,
              ]}
              footer={<FollowUp placeholder="Tell the agent what to try next…" agent="codex" />}
            >
              <AcceptancePlan
                title="Done when · 0 of 2 verified"
                entries={[
                  { id: "a", label: "Test passes 50 runs in a row", state: "failed" },
                  { id: "b", label: "No wall-clock sleeps in the test", state: "open" },
                ]}
              />
            </RecordDocument>
          }
          properties={properties([
            [
              "Status",
              <Inline gap="compact" align="center">
                <StateMark state="failed" />
                Failed
              </Inline>,
            ],
            ["Priority", <Tag tone="danger">P0</Tag>],
            ["Project", "cli"],
            [
              "Agent",
              <Inline gap="compact" align="center">
                <Icon name="terminal" size={14} />
                codex
              </Inline>,
            ],
            ["Run", "run-5b90"],
            ["Updated", "45 min ago"],
          ])}
        />
      </ConsoleShell>
    </Frame>
  ),
});

export const ConsoleRunBlockStory = defineStory({
  id: "console-block-run",
  title: "Console Blocks · Run detail",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Running run with steps and log",
  description:
    "RunDetail inside the console shell: summary figures, a progress strip, the steps as tool calls and the log of the running step.",
  covers: ["ConsoleShell", "RunDetail", "Stat", "Progress", "ChatToolCall", "OutputBlock"],
  render: () => (
    <Frame>
      <ConsoleShell
        workspace="Workcells"
        navigationLabel="Console"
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
                <Inline gap="compact" align="center">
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
    </Frame>
  ),
});

export const ConsoleCellsBlockStory = defineStory({
  id: "console-block-cells",
  title: "Console Blocks · Cells",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Agent cells with allowance meters",
  description:
    "ResourceGrid inside the console shell: each cell with its state, allowance meters or a sign-in note, and its actions.",
  covers: ["ConsoleShell", "ResourceGrid", "Status", "Progress", "Alert"],
  render: () => (
    <Frame>
      <ConsoleShell
        workspace="Workcells"
        navigationLabel="Console"
        navigation={navigation}
        tabs={tabs}
        activeId="cells"
        title="Cells"
        footer={agentsNow}
        actions={[
          <Button size="small" variant="quiet">
            Refresh allowance
          </Button>,
          <Button size="small">Add Cell</Button>,
        ]}
      >
        <ResourceGrid
          label="Cells"
          entries={[
            {
              id: "c1",
              name: "cell-claude-1",
              facts: "claude · subscription · max",
              state: "success",
              stateLabel: "ready",
              meters: [
                { label: "5-hour window", value: 42, max: 100, detail: "resets 18:00" },
                { label: "Weekly", value: 63, max: 100, detail: "resets Mon" },
              ],
              actions: [
                <Button size="small" variant="outline">
                  Use in runner
                </Button>,
                <Button size="small" variant="quiet">
                  Refresh
                </Button>,
              ],
            },
            {
              id: "c2",
              name: "cell-codex-1",
              facts: "codex · subscription",
              state: "warning",
              stateLabel: "needs login",
              note: "Sign in on this machine: workcells auth login --id cell-codex-1",
              actions: [
                <Button size="small" variant="outline">
                  Copy command
                </Button>,
                <Button size="small" variant="quiet">
                  Mark ready
                </Button>,
              ],
            },
            {
              id: "c3",
              name: "cell-pi",
              facts: "pi · provider crabbro · $12.40",
              state: "warning",
              stateLabel: "cooling 58m",
              meters: [{ label: "5-hour window", value: 91, max: 100 }],
              actions: [
                <Button size="small" variant="outline">
                  Use in runner
                </Button>,
                <Button size="small" variant="quiet">
                  Refresh
                </Button>,
              ],
            },
          ]}
          footer={
            <FollowUp
              placeholder="Run a prompt on cell-claude-1 in ~/work/web…"
              agent="cell-claude-1"
            />
          }
        />
      </ConsoleShell>
    </Frame>
  ),
});

export const ConsoleChatBlockStory = defineStory({
  id: "console-block-chat",
  title: "Console Blocks · Agent chat",
  group: "Composition examples",
  groupOrder: 110,
  variant: "A conversation with a working agent",
  description:
    "AgentChat inside the console shell: a full round. Each agent turn folds how it worked (thinking and one-line tool calls) under one line, then shows its reply and the result it submitted for review; a follow-up carries what it references; the running turn keeps its steps open with live output, and a live line sits above the composer. The task's properties sit beside it on a wide screen.",
  covers: [
    "AgentChat",
    "ChatProcess",
    "ChatTask result",
    "ChatReasoning",
    "ChatToolCall row",
    "TaskList claims",
    "ComposerPanel bar",
    "context panel",
  ],
  render: () => (
    <Frame>
      <ConsoleShell
        workspace="Workcells"
        navigationLabel="Console"
        navigation={navigation}
        tabs={tabs}
        activeId="tasks"
        title="t-101 · Redesign the settings page layout"
        actions={[
          <Button size="small" variant="outline">
            Open task
          </Button>,
        ]}
        footer={agentsNow}
      >
        <AgentChat
          label="Conversation with claude"
          dateLabel="Today 11:38"
          agent="claude"
          activity="claude is running bun test settings · 38s"
          composerHint="Follow-ups reach claude at its next start."
          turns={[
            {
              id: "u1",
              role: "user",
              author: "You",
              timestamp: "11:38",
              body: (
                <p>
                  Group the settings into sections with a sticky sidebar. Keyboard navigation has to
                  keep working, and dark mode must match the shared theme.
                </p>
              ),
            },
            {
              id: "a1",
              role: "assistant",
              author: "claude",
              timestamp: "11:39",
              process: {
                label: "Worked for 2m 41s · 5 steps",
                reasoning: {
                  label: "Thought for 12s",
                  text: "The settings page renders one long form. Grouping it means a section per concern, a sticky list of anchors, and focus order that follows the sections.",
                },
                steps: [
                  {
                    id: "s1",
                    label: "task.get",
                    summary: "t-101",
                    state: "success",
                    duration: "0.4s",
                  },
                  {
                    id: "s2",
                    label: "read",
                    summary: "src/settings/layout.tsx",
                    state: "success",
                    duration: "0.2s",
                  },
                  {
                    id: "s3",
                    label: "edit",
                    summary: "src/settings/layout.tsx +84 −31",
                    state: "success",
                    duration: "1.6s",
                  },
                  {
                    id: "s4",
                    label: "bash",
                    summary: "bun test settings",
                    state: "success",
                    duration: "41s",
                  },
                  {
                    id: "s5",
                    label: "task.result.submit",
                    summary: "candidate 1",
                    state: "success",
                    duration: "0.3s",
                  },
                ],
              },
              body: (
                <p>
                  The page now has four sections (Account, Workspace, Agents, Appearance) with a
                  sticky list beside them. The settings tests pass.
                </p>
              ),
              result: {
                title: "Candidate result 1",
                summary:
                  "Grouped settings into four sections with a sticky anchor list; 11 settings tests pass.",
                state: "waiting",
                statusLabel: "Sent back with a follow-up",
              },
            },
            {
              id: "u2",
              role: "user",
              author: "You",
              timestamp: "11:46",
              context: ["@t-103 Audit color contrast"],
              body: (
                <p>Focus skips the Appearance section. Also check the contrast notes in t-103.</p>
              ),
            },
            {
              id: "a2",
              role: "assistant",
              author: "claude",
              timestamp: "11:47",
              process: {
                label: "Working · bun test settings",
                active: true,
                steps: [
                  {
                    id: "s6",
                    label: "read",
                    summary: "task://local/t-101/followups",
                    state: "success",
                    duration: "0.1s",
                  },
                  {
                    id: "s7",
                    label: "edit",
                    summary: "src/settings/nav.tsx +22 −4",
                    state: "success",
                    duration: "0.9s",
                  },
                  {
                    id: "s8",
                    label: "bash",
                    summary: "bun test settings",
                    state: "running",
                    duration: "38s",
                  },
                ],
                live: ["✓ 11 passed", "running keyboard navigation (1 of 1)…"],
              },
              plan: {
                title: "Done when · 1 of 3 verified",
                items: [
                  { id: "c1", label: "Sections are grouped by concern", state: "success" },
                  {
                    id: "c2",
                    label: "Keyboard navigation reaches every control",
                    state: "running",
                    claim: "Agent: fixed",
                  },
                  { id: "c3", label: "Dark mode matches the shared theme", state: "queued" },
                ],
              },
            },
          ]}
          context={properties([
            [
              "Status",
              <Inline gap="compact" align="center">
                <StateMark state="running" />
                In progress
              </Inline>,
            ],
            [
              "Agent",
              <Inline gap="compact" align="center">
                <Icon name="terminal" size={14} />
                claude
              </Inline>,
            ],
            ["Run", "run-7f3a"],
            ["Project", "web"],
            ["Updated", "just now"],
          ])}
        />
      </ConsoleShell>
    </Frame>
  ),
});

/** A composer with a parent, one reference and execution choices; the host owns the draft. */
function ComposerExample() {
  const draft = signal("Split the settings sidebar into a reusable component. Follow @t-103 ");
  const project = signal("web"),
    runner = signal("auto"),
    model = signal("auto");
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
          id: "runner",
          label: "Runner",
          icon: <Icon name="terminal" size={14} />,
          options: options(["auto", "claude", "codex"]),
          value: runner,
          onValueChange: (value) => {
            runner.value = value;
          },
        },
        {
          id: "model",
          label: "Model",
          icon: <IconSource source={Cpu} size={14} />,
          options: options(["auto"]),
          value: model,
          onValueChange: (value) => {
            model.value = value;
          },
        },
      ]}
      more={{ label: "More creation options", items: [{ id: "draft", label: "Save as draft" }] }}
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

export const ConsoleComposerBlockStory = defineStory({
  id: "console-block-composer",
  title: "Console Blocks · Task composer",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Starting agent work from one prompt",
  description:
    "TaskComposer inside the console shell: a heading for where the task goes, the composer with context chips for its parent and references, project, runner and model choices in its bottom row, more ways to submit behind a menu, and starter prompts while the draft is empty.",
  covers: ["TaskComposer", "ComposerPanel", "ChoiceSelect", "context chips", "starter prompts"],
  render: () => (
    <Frame>
      <ConsoleShell
        workspace="Workcells"
        navigationLabel="Console"
        navigation={navigation}
        tabs={tabs}
        activeId="tasks"
        title="New task"
        footer={agentsNow}
      >
        <ComposerExample />
      </ConsoleShell>
    </Frame>
  ),
});
