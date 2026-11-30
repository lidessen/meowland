import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  DetailSection,
  ResourceLink,
  ResourceLinkIcon,
  ResourceLinkTitle,
  ResourceLinkDetail,
  ResourceLinkCopy,
  ResourceLinkTrailing,
  Stack,
  Timeline,
  TimelineItem,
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
      <DetailSection title="Section title" aside="Supporting note">
        <p>The body is provided by the caller.</p>
      </DetailSection>
      <Timeline>
        <TimelineItem
          status="success"
          title="Draft submitted"
          statusText="Done"
          description="09:12 · 4 files changed"
        />
        <TimelineItem
          status="returned"
          title="Review returned"
          statusText="Returned"
          description="Two comments need a reply before the next run."
        />
        <TimelineItem status="running" title="Checks running" statusText="In progress" />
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
