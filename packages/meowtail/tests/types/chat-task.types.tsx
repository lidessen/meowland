import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import {
  ChatTask,
  Button,
  ResourceLink,
  ResourceLinkIcon,
  ResourceLinkTitle,
  ResourceLinkCopy,
  ResourceLinkTrailing,
  type ChatTaskProgress,
  type WorkStatus,
  ChatTaskFooter,
} from "../../src/index";

const state = signal<WorkStatus>("queued");
const progress = signal<ChatTaskProgress | undefined>(undefined);
const task = (
  <ChatTask
    title={signal("Review the source")}
    status={state}
    statusLabel={signal<string | undefined>("Waiting for a worker")}
    progress={progress}
    executionText="The execution has not started."
    replyText="A public reply has not been requested."
  >
    <ChatTaskFooter>
      <Button>Inspect task</Button>
    </ChatTaskFooter>

    <ResourceLink render={(part) => <a {...part} href="/review.txt" />}>
      <ResourceLinkIcon />
      <ResourceLinkCopy>
        <ResourceLinkTitle>{"Review notes"}</ResourceLinkTitle>
      </ResourceLinkCopy>
      <ResourceLinkTrailing />
    </ResourceLink>
    <ChatTask title="Read a chapter" status="running" />
  </ChatTask>
);
// @ts-expect-error A task needs a readable title.
const missingTitle = <ChatTask />;
// @ts-expect-error Execution state is finite.
const invalidState = <ChatTask title="Review" status="unanswered" />;
// @ts-expect-error Progress must come from explicit numerical facts.
const invalidProgress = <ChatTask title="Review" progress="halfway" />;
// @ts-expect-error Progress needs a readable label.
const missingProgressLabel = <ChatTask title="Review" progress={{ value: 1, max: 2 }} />;
void task;
void missingTitle;
void invalidState;
void invalidProgress;
void missingProgressLabel;
