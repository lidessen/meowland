import type {
  BlockNavigationGroup as NavListGroup,
  BlockNavigationItem as NavListItem,
} from "../registry/blocks/navigation-data";
import { h, type Child } from "meowjsx";
import { derived, mapSignal, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Alert,
  Button,
  MenuItem,
  CodeBlock,
  Icon,
  Inline,
  SegmentedControl,
  Stack,
  Status,
  StatusDot,
  Tag,
  Text,
  TextShimmer,
} from "meowtail";
import { AlertTitle, AlertDescription } from "meowtail";
import {
  SegmentedControlLabel,
  SegmentedControlList,
  SegmentedControlItem,
  SegmentedControlItemLabel,
  SegmentedControlItemCount,
} from "meowtail";
import { ConsoleShell } from "../registry/blocks/console-shell";
import { TaskWorkbench } from "../registry/blocks/task-workbench";
import { RunDetail } from "../registry/blocks/run-detail";
import { ResourceList } from "../registry/blocks/resource-list";
import { AgentChat } from "../registry/blocks/agent-chat";
import { TaskComposer, type ComposerChip } from "../registry/blocks/task-composer";
import { CoordinationBoard } from "../registry/blocks/coordination-board";
import { GoalTracker } from "../registry/blocks/goal-tracker";
import { DefinitionCatalog, DefinitionDetail } from "../registry/blocks/definition-catalog";
import { SystemStatus, WorkSummary } from "../registry/blocks/system-status";
import { FormCard } from "../registry/blocks/form-card";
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
      icon: <StatusDot status="unknown" />,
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
  <Stack gap="group">
    <Inline gap="group" align="center">
      <StatusDot status="success" halo />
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
  render: () => {
    const selected = signal(taskGroups[0]!.records[0]!);
    const open = signal(true);
    return (
      <Frame>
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
                    ["Priority", <Tag>P1</Tag>],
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
                        <Tag>ui</Tag>
                        <Tag>design</Tag>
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
      </Frame>
    );
  },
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
        onCommand={() => {}}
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
                <Alert tone="danger">
                  <AlertTitle>{"The agent stopped at agent.interactive"}</AlertTitle>
                  <AlertDescription>
                    <CodeBlock
                      language="shell"
                      code={
                        "$ go test ./internal/daemon -run TestRestart -count=50\n--- FAIL: TestRestart (600.02s)\npanic: test timed out after 10m0s"
                      }
                    />
                  </AlertDescription>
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
              <Inline gap="group" align="center">
                <StateMark state="failed" />
                Failed
              </Inline>,
            ],
            ["Priority", <Tag tone="danger">P0</Tag>],
            ["Project", "cli"],
            [
              "Agent",
              <Inline gap="group" align="center">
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
    "ResourceList inside the console shell: cells counted by state beside the page actions, then one row per cell with its tags, state, actions, a bar per allowance window, its facts and what needs doing.",
  covers: ["ConsoleShell", "ResourceList", "Status", "StatusDot", "Progress", "Tag", "Separator"],
  render: () => (
    <Frame>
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
        onCommand={() => {}}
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
                  { id: "c1", label: "Sections are grouped by concern", status: "success" },
                  {
                    id: "c2",
                    label: "Keyboard navigation reaches every control",
                    status: "running",
                    claim: "Agent: fixed",
                  },
                  { id: "c3", label: "Dark mode matches the shared theme", status: "queued" },
                ],
              },
            },
          ]}
          context={properties([
            [
              "Status",
              <Inline gap="group" align="center">
                <StateMark state="running" />
                In progress
              </Inline>,
            ],
            [
              "Agent",
              <Inline gap="group" align="center">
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

export const ConsoleComposerBlockStory = defineStory({
  id: "console-block-composer",
  title: "Console Blocks · Task composer",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Starting agent work from one prompt",
  description:
    "TaskComposer inside the console shell: a heading for where the task goes, the composer with context chips for its parent and references, project, runner and model choices in its bottom row, more ways to submit behind a menu, and starter prompts while the draft is empty.",
  covers: ["TaskComposer", "ComposerPanel", "Select", "context chips", "starter prompts"],
  render: () => (
    <Frame>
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
    </Frame>
  ),
});

/* The remaining console pages as blocks: board, goals, definitions, system and forms. */
const shell = (activeId: string, title: string, children: Child) => (
  <Frame>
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
  </Frame>
);

export const ConsoleBoardBlockStory = defineStory({
  id: "console-block-board",
  title: "Console Blocks · Coordination board",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Attention beside what is moving",
  description:
    "CoordinationBoard inside the console shell: goals off track with their milestone progress and open findings beside active runs and the ranked priority queue.",
  covers: ["CoordinationBoard", "RecordCard", "GoalProgress", "ranked records"],
  render: () =>
    shell(
      "goals",
      "Board",
      <CoordinationBoard
        notices={
          <Alert tone="warning" layout="bar">
            <AlertDescription>One goal file could not be read.</AlertDescription>
          </Alert>
        }
        goals={[
          {
            id: "g1",
            title: "Ship the console redesign",
            health: { state: "success", label: "On track" },
            done: 2,
            total: 4,
            facts: "moved 30m ago",
          },
          {
            id: "g2",
            title: "CLI parity with the web console",
            health: { state: "warning", label: "Stale" },
            done: 1,
            total: 3,
            facts: "moved 6d ago",
          },
        ]}
        goalsLink={{ label: "View goals", href: "#goals" }}
        runsLink={{ label: "View runs", href: "#runs" }}
        findings={[
          {
            id: "f1",
            title: "Daemon restart test depends on the wall clock",
            state: "blocked",
            facts: ["f-1", "found by nightly-review"],
            tag: { label: "Medium", tone: "warning" },
          },
        ]}
        running={[
          {
            id: "r1",
            title: "herdr-work · t-101",
            state: "running",
            facts: ["run-7f3a", "claude"],
            age: "3m 4s",
          },
        ]}
        queue={[
          {
            id: "t-108",
            title: "Document the Context path protocol",
            state: "pending",
            rank: 1,
            facts: ["t-108", "core"],
            tag: { label: "P2" },
          },
          {
            id: "t-102",
            title: "Split the sidebar into a reusable component",
            state: "pending",
            rank: 2,
            facts: ["t-102", "web"],
          },
        ]}
      />,
    ),
});

export const ConsoleGoalsBlockStory = defineStory({
  id: "console-block-goals",
  title: "Console Blocks · Goal tracker",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Goals with their milestones",
  description:
    "GoalTracker inside the console shell: goals as cards with milestones checked off, a status filter with counts and the milestone total.",
  covers: ["GoalTracker", "SegmentedControl count", "milestones"],
  render: () =>
    shell(
      "goals",
      "Goals",
      <GoalTracker
        goals={[
          {
            id: "g1",
            title: "Ship the console redesign",
            status: "active",
            milestones: [
              { id: "1", label: "Settle navigation", done: true },
              { id: "2", label: "Task workbench", done: true },
              { id: "3", label: "Run detail timeline", done: false },
              { id: "4", label: "Cells management", done: false },
            ],
          },
          {
            id: "g2",
            title: "CLI parity with the web console",
            status: "active",
            milestones: [
              { id: "1", label: "dry-run", done: true },
              { id: "2", label: "JSON output everywhere", done: false },
            ],
          },
          {
            id: "g3",
            title: "Contributor documentation",
            status: "done",
            milestones: [{ id: "1", label: "Architecture page", done: true }],
          },
        ]}
      />,
    ),
});

export const ConsoleDefinitionsBlockStory = defineStory({
  id: "console-block-definitions",
  title: "Console Blocks · Definitions",
  group: "Composition examples",
  groupOrder: 110,
  variant: "A catalog and one definition",
  description:
    "DefinitionCatalog and DefinitionDetail inside the console shell: definitions with a load problem and their triggers, then one definition's properties, recent runs and source.",
  covers: ["DefinitionCatalog", "DefinitionDetail", "load problems", "source JSON"],
  render: () =>
    shell(
      "cells",
      "Actions",
      <Stack gap="panel">
        <DefinitionCatalog
          title="Action definitions"
          description="Actions start runs when their trigger fires."
          problems={['actions/legacy.yaml: unknown field "retries"']}
          definitions={[
            {
              id: "herdr-work",
              name: "herdr-work",
              href: "#herdr-work",
              enabled: true,
              trigger: "on task.status_changed",
              workflow: "herdr-task",
              version: "3",
              source: "local",
            },
            {
              id: "nightly-review",
              name: "nightly-review",
              href: "#nightly-review",
              enabled: true,
              trigger: "cron 0 3 * * *",
              version: "1",
              source: "local",
            },
            {
              id: "sync-memory",
              name: "sync-memory",
              enabled: false,
              version: "2",
              source: "plugin:memory",
            },
          ]}
        />
        <DefinitionDetail
          crumbs={["Actions", "local"]}
          title="herdr-work"
          state="done"
          stateLabel="Enabled"
          back={{ label: "All actions", href: "#actions" }}
          properties={[
            ["Trigger", <code>on task.status_changed</code>],
            ["Workflow", <code>herdr-task</code>],
            ["Version", "3"],
          ]}
          runs={[
            {
              id: "run-7f3a",
              title: "run-7f3a",
              state: "running",
              facts: ["Running", "3m 17s"],
              age: "3m",
            },
          ]}
          source={{ id: "herdr-work", version: 3, trigger: { on: "task.status_changed" } }}
        />
      </Stack>,
    ),
});

export const ConsoleSystemBlockStory = defineStory({
  id: "console-block-system",
  title: "Console Blocks · System status",
  group: "Composition examples",
  groupOrder: 110,
  variant: "The host at a glance",
  description:
    "SystemStatus inside the console shell: daemon, attention, tasks and plugins as figures, what waits beside what ran, and every plugin instance; WorkSummary is the same facts for an empty detail column.",
  covers: ["SystemStatus", "WorkSummary", "Table", "StatGroup"],
  render: () =>
    shell(
      "inbox",
      "System",
      <Stack gap="panel">
        <SystemStatus
          figures={[
            {
              label: "Daemon",
              value: <Status status="success" label="Running" />,
              detail: "Uptime 3h 12m",
            },
            { label: "Needs you", value: "3", detail: "Review, blocked or failed" },
            { label: "Active tasks", value: "3", detail: "2 pending" },
            { label: "Plugins running", value: "2/4", detail: "1 failed" },
          ]}
          attention={[
            {
              id: "t-109",
              title: "Tighten the release checklist",
              state: "review",
              facts: ["t-109", "result ready"],
              age: "8m",
            },
          ]}
          recent={[
            {
              id: "run-5b90",
              title: "nightly-review",
              state: "failed",
              facts: ["run-5b90", "Failed"],
            },
          ]}
          components={[
            {
              id: "task",
              name: "task/local",
              enabled: true,
              state: "success",
              stateLabel: "running",
            },
            {
              id: "agent",
              name: "agent/project-a",
              enabled: true,
              state: "error",
              stateLabel: "failed",
            },
            {
              id: "memory",
              name: "memory/default",
              enabled: false,
              state: "idle",
              stateLabel: "stopped",
            },
          ]}
        />
        <WorkSummary
          icon={<Icon name="list-checks" size={28} />}
          title="3 items wait on you"
          copy="Select one to review it."
          figures={[
            { label: "Daemon", value: "Running" },
            { label: "Active tasks", value: "3" },
            { label: "Running", value: "1" },
          ]}
        />
      </Stack>,
    ),
});

export const ConsoleFormBlockStory = defineStory({
  id: "console-block-form",
  title: "Console Blocks · Form card",
  group: "Composition examples",
  groupOrder: 110,
  variant: "An operational form",
  description:
    "FormCard inside the console shell: short fields share rows, the working directory and prompt take a row each, and a field appears only when another value needs it.",
  covers: ["FormCard", "conditional field", "wide fields"],
  render: () => {
    const mode = signal("subscription");
    return shell(
      "cells",
      "Cells",
      <Stack gap="panel">
        <FormCard
          title="Add a cell"
          fields={[
            {
              name: "harness",
              label: "Harness",
              kind: "select",
              options: ["claude", "codex", "cursor"].map((value) => ({ value, label: value })),
            },
            {
              name: "mode",
              label: "Mode",
              kind: "select",
              options: ["subscription", "provider"].map((value) => ({ value, label: value })),
              value: mode,
              onChange: (value) => {
                mode.value = value;
              },
            },
            {
              name: "providerRef",
              label: "Provider reference",
              hidden: derived(() => mode.value !== "provider"),
            },
            { name: "note", label: "Note", placeholder: "Optional" },
          ]}
          submitLabel="Add cell"
          onCancel={() => {}}
          onSubmit={() => {}}
        />
        <FormCard
          title="Run a cell"
          description="Send one prompt to a cell."
          note="The run appears under Runs."
          fields={[
            {
              name: "authId",
              label: "Cell",
              kind: "select",
              options: [
                { value: "", label: "Automatic" },
                { value: "cell-claude-1", label: "cell-claude-1 · claude" },
              ],
            },
            { name: "model", label: "Model", placeholder: "Optional" },
            {
              name: "workdir",
              label: "Working directory",
              placeholder: "/absolute/path/to/project",
              hint: "An absolute path on this machine; the cell works inside it.",
              required: true,
              wide: true,
            },
            { name: "prompt", label: "Prompt", kind: "textarea", required: true, wide: true },
          ]}
          submitLabel="Run cell"
          onSubmit={() => {}}
        />
      </Stack>,
    );
  },
});
