import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  DetailSection,
  DetailSectionAside,
  DetailSectionBody,
  DetailSectionHeader,
  DetailSectionTitle,
  ResourceLink,
  ResourceLinkIcon,
  ResourceLinkTitle,
  ResourceLinkDetail,
  ResourceLinkCopy,
  ResourceLinkTrailing,
  Stack,
  Timeline,
  TimelineItem,
  TimelineItemMarker,
  TimelineItemContent,
  TimelineItemHead,
  TimelineItemTitle,
  TimelineItemStatus,
  TimelineItemDescription,
} from "meowtail";

export const DetailComponentsStory = defineStory({
  id: "detail-components",
  title: "Detail Section · Sections, timeline, and resource references",
  group: "Pages and layout",
  groupOrder: 10,
  component: "DetailSection",
  variant: "Standalone component states",
  description:
    "Shows the shared detail components on their own; does not simulate a work detail panel.",
  render: () => (
    <Stack>
      <DetailSection>
        <DetailSectionHeader>
          <DetailSectionTitle>Section title</DetailSectionTitle>
          <DetailSectionAside>Supporting note</DetailSectionAside>
        </DetailSectionHeader>
        <DetailSectionBody>
          <p>The body is provided by the caller.</p>
        </DetailSectionBody>
      </DetailSection>
      <Timeline>
        <TimelineItem status="success">
          <TimelineItemMarker />
          <TimelineItemContent>
            <TimelineItemHead>
              <TimelineItemTitle>{"Draft submitted"}</TimelineItemTitle>
              <TimelineItemStatus>{"Done"}</TimelineItemStatus>
            </TimelineItemHead>
            <TimelineItemDescription>{"09:12 · 4 files changed"}</TimelineItemDescription>
          </TimelineItemContent>
        </TimelineItem>
        <TimelineItem status="returned">
          <TimelineItemMarker />
          <TimelineItemContent>
            <TimelineItemHead>
              <TimelineItemTitle>{"Review returned"}</TimelineItemTitle>
              <TimelineItemStatus>{"Returned"}</TimelineItemStatus>
            </TimelineItemHead>
            <TimelineItemDescription>
              {"Two comments need a reply before the next run."}
            </TimelineItemDescription>
          </TimelineItemContent>
        </TimelineItem>
        <TimelineItem status="running">
          <TimelineItemMarker />
          <TimelineItemContent>
            <TimelineItemHead>
              <TimelineItemTitle>{"Checks running"}</TimelineItemTitle>
              <TimelineItemStatus>{"In progress"}</TimelineItemStatus>
            </TimelineItemHead>
          </TimelineItemContent>
        </TimelineItem>
      </Timeline>
      <ResourceLink render={(part) => <a {...part} href="#sample" />}>
        <ResourceLinkIcon />
        <ResourceLinkCopy>
          <ResourceLinkTitle>{"Sample link"}</ResourceLinkTitle>
          <ResourceLinkDetail>{"Link style"}</ResourceLinkDetail>
        </ResourceLinkCopy>
        <ResourceLinkTrailing />
      </ResourceLink>
      <ResourceLink>
        <ResourceLinkIcon />
        <ResourceLinkCopy>
          <ResourceLinkTitle>
            {"A very long sample resource name to observe how caller-supplied long text behaves"}
          </ResourceLinkTitle>
          <ResourceLinkDetail>{"Button style"}</ResourceLinkDetail>
        </ResourceLinkCopy>
        <ResourceLinkTrailing />
      </ResourceLink>
    </Stack>
  ),
});
