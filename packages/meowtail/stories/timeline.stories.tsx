import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  Button,
  Timeline,
  TimelineItem,
  TimelineItemMarker,
  TimelineItemContent,
  TimelineItemHead,
  TimelineItemTitle,
  TimelineItemStatus,
  TimelineItemDescription,
  TimelineItemActions,
} from "meowtail";
import { Specimen, Specimens } from "./specimen";

export const TimelineStory = defineStory({
  id: "timeline",
  title: "Timeline · Events and their states",
  component: "Timeline",
  group: "Records and surfaces",
  groupOrder: 60,
  description:
    "An ordered history combines readable state labels, details, and optional actions for each event.",
  covers: ["Timeline", "TimelineItem", "state labels", "description", "actions"],
  render: () => (
    <Specimens>
      <Specimen label="Recent activity" width="content">
        <Timeline>
          <TimelineItem status="running">
            <TimelineItemMarker />
            <TimelineItemContent>
              <TimelineItemHead>
                <TimelineItemTitle>{"Checks running"}</TimelineItemTitle>
                <TimelineItemStatus>{"In progress"}</TimelineItemStatus>
              </TimelineItemHead>
              <TimelineItemDescription>
                {"The host is checking the submitted changes."}
              </TimelineItemDescription>
            </TimelineItemContent>
          </TimelineItem>
          <TimelineItem status="success">
            <TimelineItemMarker />
            <TimelineItemContent>
              <TimelineItemHead>
                <TimelineItemTitle>{"Changes received"}</TimelineItemTitle>
                <TimelineItemStatus>{"Complete"}</TimelineItemStatus>
              </TimelineItemHead>
              <TimelineItemDescription>
                {"All files were received and are ready for review."}
              </TimelineItemDescription>
              <TimelineItemActions>
                {
                  <Button size="small" variant="quiet">
                    View details
                  </Button>
                }
              </TimelineItemActions>
            </TimelineItemContent>
          </TimelineItem>
          <TimelineItem>
            <TimelineItemMarker />
            <TimelineItemContent>
              <TimelineItemHead>
                <TimelineItemTitle>{"Request created"}</TimelineItemTitle>
                <TimelineItemStatus>{"Recorded"}</TimelineItemStatus>
              </TimelineItemHead>
            </TimelineItemContent>
          </TimelineItem>
        </Timeline>
      </Specimen>
      <Specimen label="Empty history">
        <Timeline aria-label="No events" />
      </Specimen>
    </Specimens>
  ),
});
