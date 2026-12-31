import { uiTokens } from "meowtail/theme";
import { h, keyed, type Child } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import { Conversation, MessageList, Message } from "meowtail/chat";
import { Button, Stack, Inline } from "meowtail";

export const ConversationReading = defineStory({
  id: "chat-conversation",
  title: "Conversation · Following new replies",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "Conversation",
  variant: "Reading continuity",
  description:
    "Scroll up and add replies: your reading position stays put. Back to latest message floats over the bottom edge, and once used the view follows new replies again.",
  covers: [
    "Conversation",
    "ConversationLatest",
    "MessageList",
    "streaming",
    "scroll",
    "floating latest",
    "cleanup",
  ],
  render: () => {
    const messages = signal(Array.from({ length: 8 }, (_, index) => index));
    const latestText = signal("");
    const makeView = () => (
      <Conversation
        labels={{ viewport: "Example conversation reading area" }}

        style={{
          height: "360px",
          border: `1px solid ${uiTokens.line.control}`,
          borderRadius: `${uiTokens.radius.lg}`,
        }}
      >
        <MessageList>
          {keyed(
            messages,
            (index) => index,
            (message) => {
              const index = message.value;
              return (
                <Message
                  role={index % 2 ? "assistant" : "user"}
                  author={index % 2 ? "Assistant" : "You"}
                >
                  <p>
                    {index % 2
                      ? `Reply ${index + 1}: I checked the narrow-screen layout of the page. Long file names must keep their full name, and tool feedback should stay next to its message.`
                      : `Message ${index + 1}: Continue checking the reading experience and list the items that need my decision.`}
                  </p>
                  {index % 2 ? (
                    <p>
                      This paragraph is local content for observing scrolling. While you review
                      earlier messages, a new reply does not force you away from your current
                      reading position; return to the latest message when you are ready.
                    </p>
                  ) : null}
                </Message>
              );
            },
          )}
          <p>{latestText}</p>
        </MessageList>
      </Conversation>
    );
    const view = signal<Child>(makeView());
    let mounted = true;
    return (
      <Stack>
        <Inline wrap>
          <Button
            variant="outline"
            onClick={() => {
              messages.value = [...messages.value, messages.value.length];
            }}
          >
            Add a reply
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              latestText.value +=
                "Continuing the current reply: check the reading position while content changes.";
            }}
          >
            Continue the current reply
          </Button>
          <Button
            variant="quiet"
            onClick={() => {
              mounted = !mounted;
              view.value = mounted ? makeView() : <p>The reading region is collapsed.</p>;
            }}
          >
            Collapse / expand reading region
          </Button>
        </Inline>
        {view}
      </Stack>
    );
  },
});
