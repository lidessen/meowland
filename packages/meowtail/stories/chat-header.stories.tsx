import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  Button,
  ChatHeader,
  ChatStatus,
  Stack,
  ChatHeaderActions,
  ChatHeaderControls,
  ChatHeaderDescription,
  ChatHeaderStatus,
} from "meowtail";

export const ChatHeaderStory = defineStory({
  id: "chat-header",
  title: "Chat Header · Status and actions",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "ChatHeader",
  variant: "Narrow screen and long title",
  description:
    "The conversation's name with an optional eyebrow and description, its live status, and the actions that apply to the whole conversation. Status and actions wrap below a long title.",
  render: () => (
    <Stack>
      <ChatHeader title="Assistant" />
      <ChatHeader
        eyebrow="Current project"
        title="Review the component's text, icons, dark surfaces, and narrow-screen interactions"
      >
        <ChatHeaderDescription>
          Keeps the work context; status and actions wrap naturally on narrow screens.
        </ChatHeaderDescription>
        <ChatHeaderControls>
          <ChatHeaderStatus>
            <ChatStatus presence="busy">Processing</ChatStatus>
          </ChatHeaderStatus>
          <ChatHeaderActions>
            <Button variant="outline" size="small">
              Stop
            </Button>
          </ChatHeaderActions>
        </ChatHeaderControls>
      </ChatHeader>
      <ChatHeader title="Waiting for your decision">
        <ChatHeaderControls>
          <ChatHeaderStatus>
            <ChatStatus presence="waiting">Waiting for confirmation</ChatStatus>
          </ChatHeaderStatus>
          <ChatHeaderActions>
            <Button size="small">View request</Button>
          </ChatHeaderActions>
        </ChatHeaderControls>
      </ChatHeader>
    </Stack>
  ),
});
