import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { Button, Inline } from "meowtail";
import { Icon } from "meowtail/icons";
import { ConsoleShell } from "./console-shell";
import { AgentChat, type AgentTurn } from "./agent-chat";
import { StateMark } from "./console-parts";
import { agentsNow, navigation, properties, tabs } from "./console-data";

export function AgentChatPage() {
  const turns = signal<readonly AgentTurn[]>([
    {
      id: "u1",
      role: "user",
      author: "You",
      timestamp: "11:38",
      body: (
        <p>
          Group the settings into sections with a sticky sidebar. Keyboard navigation has to keep
          working, and dark mode must match the shared theme.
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
          The page now has four sections (Account, Workspace, Agents, Appearance) with a sticky list
          beside them. The settings tests pass.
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
      body: <p>Focus skips the Appearance section. Also check the contrast notes in t-103.</p>,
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
  ]);
  return (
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
        turns={turns}
        onSend={(text) => {
          turns.value = [
            ...turns.value,
            {
              id: `preview-follow-up-${turns.value.length}`,
              role: "user",
              author: "You",
              body: <p>{text}</p>,
            },
          ];
        }}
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
  );
}
