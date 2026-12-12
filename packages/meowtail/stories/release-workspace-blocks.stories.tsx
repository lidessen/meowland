import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { BlockFrame } from "./block-frame";
import { Chat05 } from "../blocks/chat-05";
import { Chat06 } from "../blocks/chat-06";
import { Chat07 } from "../blocks/chat-07";
import { Docs02 } from "../blocks/docs-02";
import { Table04 } from "../blocks/table-04";
import { Docs03 } from "../blocks/docs-03";

export const Chat05Story = defineStory({
  id: "block-chat-05",
  title: "Release Workspace · Agent transcript",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Agent transcript",
  description:
    "Review the sources, edit a release draft and ask a follow-up without losing your place.",
  covers: [
    "ChatProcess",
    "Reasoning",
    "Tool",
    "ComposerPanel",
    "Markdown",
    "Prose",
    "Callout",
    "Textarea",
  ],
  render: () => (
    <BlockFrame>
      <Chat05 />
    </BlockFrame>
  ),
});

export const Chat06Story = defineStory({
  id: "block-chat-06",
  title: "Release Workspace · Tool execution",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Tool execution",
  description: "Inspect the failed release check, review its output and retry.",
  covers: ["Tool", "Terminal"],
  render: () => (
    <BlockFrame>
      <Chat06 />
    </BlockFrame>
  ),
});

export const Chat07Story = defineStory({
  id: "block-chat-07",
  title: "Release Workspace · Approval",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Approval",
  description: "Review a proposed change and confirm a decision with a note.",
  covers: ["Dialog", "Button"],
  render: () => (
    <BlockFrame>
      <Chat07 />
    </BlockFrame>
  ),
});

export const Docs02Story = defineStory({
  id: "block-docs-02",
  title: "Release Workspace · Document blocks",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Document blocks",
  description: "Arrange release notes and select adjacent paragraphs for review.",
  covers: ["ItemGroup", "Item", "Collapsible"],
  render: () => (
    <BlockFrame>
      <Docs02 />
    </BlockFrame>
  ),
});

export const Table04Story = defineStory({
  id: "block-table-04",
  title: "Release Workspace · Database workspace",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Database workspace",
  description: "Inspect a release task, check records and edit a field independently.",
  covers: ["Table", "Checkbox"],
  render: () => (
    <BlockFrame>
      <Table04 />
    </BlockFrame>
  ),
});

export const Docs03Story = defineStory({
  id: "block-docs-03",
  title: "Release Workspace · Document assistant",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Document assistant",
  description: "Ask for a rewrite and compare it with the current paragraph before applying it.",
  covers: ["ItemGroup", "Item", "Textarea", "Button"],
  render: () => (
    <BlockFrame>
      <Docs03 />
    </BlockFrame>
  ),
});
