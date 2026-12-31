import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { ChatBubble, Message } from "meowtail/chat";
import { Prose, Stack } from "meowtail";
import { AssistantMarkdown } from "../../src/chat/assistant-markdown";

function readingBlocks() {
  return [
    <h2>Overview</h2>,
    <p>First paragraph.</p>,
    <p>Second paragraph.</p>,
    <h2>Details</h2>,
    <h3>Follow-up</h3>,
    <p>Detail paragraph.</p>,
    <h2>Next steps</h2>,
  ];
}

export const ProseRhythmStory = defineStory({
  id: "prose-rhythm",
  title: "Prose rhythm fixture",
  render: () => (
    <Stack>
      <ChatBubble id="rhythm-bubble">{readingBlocks()}</ChatBubble>
      <Message role="user" author="You">
        <p>One question.</p>
      </Message>
      <Message role="assistant" author="Assistant">
        <p>One reply.</p>
      </Message>
      <Prose id="rhythm-prose">{readingBlocks()}</Prose>
      <Message role="assistant" author="Assistant" surface="none">
        <Prose id="rhythm-nested-prose">{readingBlocks()}</Prose>
      </Message>
      <Message role="assistant" author="Assistant">
        <AssistantMarkdown
          text={[
            "## Overview",
            "First paragraph.",
            "Second paragraph.",
            "## Details",
            "```ts\nconst value = 1;\n```",
            "## Next steps",
          ].join("\n\n")}
        />
      </Message>
    </Stack>
  ),
});
