import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import {
  Button,
  ResourceLink,
  ResourceLinkIcon,
  ResourceLinkTitle,
  ResourceLinkCopy,
  ResourceLinkTrailing,
  type WorkStatus,
} from "../../src";
import { Task, type TaskProgress, TaskFooter } from "../../src/chat";

const state = signal<WorkStatus>("queued");
const progress = signal<TaskProgress | undefined>(undefined);
const task = (
  <Task
    title={signal("Review the source")}
    status={state}
    statusLabel={signal<string | undefined>("Waiting for a worker")}
    progress={progress}
    executionText="The execution has not started."
    replyText="A public reply has not been requested."
  >
    <TaskFooter>
      <Button>Inspect task</Button>
    </TaskFooter>

    <ResourceLink render={(part) => <a {...part} href="/review.txt" />}>
      <ResourceLinkIcon />
      <ResourceLinkCopy>
        <ResourceLinkTitle>{"Review notes"}</ResourceLinkTitle>
      </ResourceLinkCopy>
      <ResourceLinkTrailing />
    </ResourceLink>
    <Task title="Read a chapter" status="running" />
  </Task>
);
// @ts-expect-error A task needs a readable title.
const missingTitle = <Task />;
// @ts-expect-error Execution state is finite.
const invalidState = <Task title="Review" status="unanswered" />;
// @ts-expect-error Progress must come from explicit numerical facts.
const invalidProgress = <Task title="Review" progress="halfway" />;
// @ts-expect-error Progress needs a readable label.
const missingProgressLabel = <Task title="Review" progress={{ value: 1, max: 2 }} />;
void task;
void missingTitle;
void invalidState;
void invalidProgress;
void missingProgressLabel;
