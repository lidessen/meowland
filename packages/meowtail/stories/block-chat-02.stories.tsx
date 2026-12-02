import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { BlockFrame } from "./block-frame";
import { ChatWithHistory } from "../blocks/chat-02";

export const ChatWithHistoryBlockStory = defineStory({
  id: "block-chat-02",
  title: "Chat With History · Drafting an email",
  group: "Composition examples",
  groupOrder: 110,
  variant: "History sidebar, conversation and prompt input",
  description:
    "A chat page: conversation history grouped by day in a sidebar, the open conversation and a prompt input that adds a message and a canned reply. On a phone the history moves into a drawer.",
  covers: ["Sidebar", "Conversation", "MessageList", "Message", "ComposerPanel", "Drawer"],
  render: () => (
    <BlockFrame>
      <ChatWithHistory />
    </BlockFrame>
  ),
});
