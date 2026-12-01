import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import {
  Status,
  TimelineItem,
  WorkCard,
  WorkCardTitle,
  WorkCardStatus,
  WorkCardStatusLabel,
  type WorkStatus,
  TimelineItemMarker,
  TimelineItemContent,
  TimelineItemHead,
  TimelineItemTitle,
  TimelineItemStatus,
} from "../../src/components";
import { ChatTask, ChatToolCall } from "../../src/chat";

const work = signal<WorkStatus>("returned");
const accepted = (
  <div>
    <Status status={work}>Returned</Status>
    <WorkCard status={work}>
      <WorkCardTitle>Review</WorkCardTitle>
      <WorkCardStatus>
        <WorkCardStatusLabel>Reply not received</WorkCardStatusLabel>
      </WorkCardStatus>
    </WorkCard>
    <TimelineItem status={work}>
      <TimelineItemMarker />
      <TimelineItemContent>
        <TimelineItemHead>
          <TimelineItemTitle>{"Review"}</TimelineItemTitle>
          <TimelineItemStatus>{"Returned"}</TimelineItemStatus>
        </TimelineItemHead>
      </TimelineItemContent>
    </TimelineItem>
    <ChatTask title="Review" status="canceled" />
    <ChatToolCall tool="Read" status="warning" />
  </div>
);
void accepted;
// @ts-expect-error Legacy tone names are not work statuses.
const oldTone = <Status status="processing">Running</Status>;
// @ts-expect-error The prior completion alias is no longer a work status.
const oldCompletion = <ChatToolCall tool="Read" status="complete" />;
// @ts-expect-error A work status is not the card's display text.
const displayAsStatus = <WorkCard status="Waiting for reply" />;
// @ts-expect-error The old state prop is not a work status carrier.
const oldProp = <ChatTask title="Review" state="running" />;
// @ts-expect-error Card markup is composed with parts.
const oldCardMarkup = <WorkCard title="Review" />;
void [oldTone, oldCompletion, displayAsStatus, oldProp, oldCardMarkup];
