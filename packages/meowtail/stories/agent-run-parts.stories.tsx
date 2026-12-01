import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { ChatToolCall, Inline, Progress, Stack, TaskList, Text } from "meowtail";
import { Measure } from "./specimen";

export const ProgressRingStory = defineStory({
  id: "progress-ring",
  title: "Progress · Ring with its value and limit tones",
  group: "Feedback and labels",
  groupOrder: 80,
  component: "Progress",
  variant: "Ring and tones",
  description:
    "The ring shape shows a known amount with its value in the middle, such as an allowance. Warning and danger tones mark an amount near or past its limit, on the ring and on the bar.",
  covers: ["shape ring", "tone accent", "tone warning", "tone danger", "bar tones"],
  render: () => (
    <Stack>
      <Inline gap="panel" align="center">
        <Progress shape="ring" aria-label="5-hour window" value={42} max={100}>
          42%
        </Progress>
        <Progress shape="ring" tone="warning" aria-label="5-hour window" value={91} max={100}>
          91%
        </Progress>
        <Progress shape="ring" tone="danger" aria-label="Weekly" value={100} max={100}>
          100%
        </Progress>
      </Inline>
      <Measure width="narrow">
        <Stack gap="group">
          <Text variant="caption">Weekly · 63%</Text>
          <Progress aria-label="Weekly" value={63} max={100} />
          <Text variant="caption">5-hour window · 91%</Text>
          <Progress tone="warning" aria-label="5-hour window" value={91} max={100} />
        </Stack>
      </Measure>
    </Stack>
  ),
});

export const ToolCallRowStory = defineStory({
  id: "chat-tool-call-row",
  title: "Chat Tool Call · One line per step in a run",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "ChatToolCall",
  variant: "Row density with durations",
  description:
    "Row density keeps each call on one line at any width: the state glyph leads, the target truncates and the duration ends the line. The running step shows its latest output under it.",
  covers: ["density row", "duration", "state glyph", "running output", "narrow host"],
  render: () => (
    <Measure width="narrow">
      <Stack gap="group">
        <ChatToolCall
          density="row"
          label="task.get"
          summary="t-101"
          duration="0.4s"
          status="success"
        />
        <ChatToolCall
          density="row"
          label="resource.read"
          summary="task://local/t-101/followups"
          duration="1.1s"
          status="success"
        />
        <ChatToolCall
          density="row"
          label="agent.interactive"
          summary="herdr pane web/2"
          duration="3m 11s"
          status="running"
          output={
            "edited src/settings/layout.tsx +84 −31\n✓ bun test settings · 12 passed\nchecking keyboard navigation"
          }
          maxLines={6}
        />
        <ChatToolCall density="row" label="task.result.submit" status="queued" />
      </Stack>
    </Measure>
  ),
});

export const TaskListClaimStory = defineStory({
  id: "task-list-claims",
  title: "Task List · Agent claims beside verified steps",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "TaskList",
  variant: "Claims kept apart from state",
  description:
    "Acceptance criteria as a plan. The agent's report sits beside a step as a claim; the marker keeps the verified state, so a claimed step is still open until someone checks it.",
  covers: ["claim", "claim on an open step", "checking", "failed"],
  render: () => (
    <Measure width="narrow">
      <TaskList
        title="Done when"
        items={[
          {
            id: "a",
            label: "Sections are grouped by concern",
            status: "queued",
            claim: "Agent: done",
          },
          { id: "b", label: "Keyboard navigation reaches every control", status: "running" },
          {
            id: "c",
            label: "Test passes 50 runs in a row",
            status: "error",
            claim: "Agent: flaky at run 37",
          },
          { id: "d", label: "Dark mode matches the shared theme", status: "success" },
        ]}
      />
    </Measure>
  ),
});
