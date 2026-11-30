import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { Status, TimelineItem, WorkCard, type WorkStatus } from "../../src/components";
import { ChatTask, ChatToolCall } from "../../src/chat";

const work = signal<WorkStatus>("returned");
const accepted = (
  <div>
    <Status status={work} label="Returned" />
    <WorkCard title="Review" status={work} statusText="Reply not received" />
    <TimelineItem title="Review" status={work} statusText="Returned" />
    <ChatTask title="Review" status="canceled" />
    <ChatToolCall label="Read" status="warning" />
  </div>
);
void accepted;
// @ts-expect-error Legacy tone names are not work statuses.
const oldTone = <Status status="processing" label="Running" />;
// @ts-expect-error The prior completion alias is no longer a work status.
const oldCompletion = <ChatToolCall label="Read" status="complete" />;
// @ts-expect-error A work status is not the card's display text.
const displayAsStatus = <WorkCard title="Review" status="Waiting for reply" />;
// @ts-expect-error The old state prop is not a work status carrier.
const oldProp = <ChatTask title="Review" state="running" />;
void [oldTone, oldCompletion, displayAsStatus, oldProp];
