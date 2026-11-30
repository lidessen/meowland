import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  ResourceLink,
  ResourceLinkIcon,
  ResourceLinkTitle,
  ResourceLinkDetail,
  ResourceLinkCopy,
  ResourceLinkTrailing,
} from "meowtail";
import { Note, Specimen, Specimens } from "./specimen";

export const ResourceLinkStory = defineStory({
  id: "resource-link",
  title: "Resource Link · References and actions",
  component: "ResourceLink",
  group: "Records and surfaces",
  groupOrder: 60,
  description:
    "A resource can link to a destination or invoke an in-page action supplied by the host.",
  covers: ["ResourceLink", "anchor", "button", "detail", "trailing"],
  render: () => {
    const feedback = signal("No resource opened.");
    return (
      <Specimens>
        <Specimen label="Document" width="content">
          <ResourceLink render={(part) => <a {...part} href="#guide" />}>
            <ResourceLinkIcon />
            <ResourceLinkCopy>
              <ResourceLinkTitle>{"Component guide"}</ResourceLinkTitle>
              <ResourceLinkDetail>{"docs/guide · Revision 2"}</ResourceLinkDetail>
            </ResourceLinkCopy>
            <ResourceLinkTrailing />
          </ResourceLink>
        </Specimen>
        <Specimen label="In-page action" width="content">
          <ResourceLink
            onClick={() => {
              feedback.value = "Opened the local preview.";
            }}
          >
            <ResourceLinkIcon />
            <ResourceLinkCopy>
              <ResourceLinkTitle>
                {"Open the local preview of a longer resource name that may wrap in a narrow space"}
              </ResourceLinkTitle>
              <ResourceLinkDetail>{"Preview · Available locally"}</ResourceLinkDetail>
            </ResourceLinkCopy>
            <ResourceLinkTrailing>{"Open"}</ResourceLinkTrailing>
          </ResourceLink>
          <Note role="status">{feedback}</Note>
        </Specimen>
      </Specimens>
    );
  },
});
