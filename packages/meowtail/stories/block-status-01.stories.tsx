import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { BlockFrame } from "./block-frame";
import { StatusPages } from "../blocks/status-01";

export const StatusPagesBlockStory = defineStory({
  id: "block-status-01",
  title: "Status Pages · Not found, error and empty workspace",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Three pages built on Empty",
  description:
    "A page that does not exist, a page that failed to load with a reference to quote, and a workspace with nothing in it yet. Each is an Empty with an illustration, one line of help and the next step.",
  covers: ["Empty", "EmptyIllustration", "EmptyAction", "SegmentedControl", "ActionRow"],
  render: () => (
    <BlockFrame>
      <StatusPages />
    </BlockFrame>
  ),
});
