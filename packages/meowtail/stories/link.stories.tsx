import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  Link,
  ResourceLink,
  ResourceLinkIcon,
  ResourceLinkTitle,
  ResourceLinkDetail,
  ResourceLinkCopy,
  ResourceLinkTrailing,
  Stack,
} from "meowtail";

export const LinkStory = defineStory({
  id: "text-link",
  title: "Link · Inline text",
  group: "Content and inspection",
  groupOrder: 70,
  component: "Link",
  description:
    "A themed inline text link inside a sentence. ResourceLink remains the whole-row reference to an openable object.",
  covers: ["Link href", "inline text", "distinct from ResourceLink"],
  render: () => (
    <Stack align="start">
      <p>
        Open the{" "}
        <Link href="https://github.com/lidessen/meowland" target="_blank" rel="noreferrer">
          Meowland repository
        </Link>{" "}
        for the library source.
      </p>
      <ResourceLink render={(part) => <a {...part} href="https://github.com/lidessen/meowland" />}>
        <ResourceLinkIcon />
        <ResourceLinkCopy>
          <ResourceLinkTitle>{"Meowland repository"}</ResourceLinkTitle>
          <ResourceLinkDetail>{"Whole-row reference, not an inline link"}</ResourceLinkDetail>
        </ResourceLinkCopy>
        <ResourceLinkTrailing />
      </ResourceLink>
    </Stack>
  ),
});
