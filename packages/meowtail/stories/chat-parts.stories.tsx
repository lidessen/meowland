import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  ChatBubble,
  PromptInput,
  ChatFrame,
  ChatHeader,
  ChatHeaderControls,
  ChatHeaderStatus,
  Message,
  MessageActionGroup,
  MessageActions,
  MessageList,
  ChatStatus,
} from "meowtail/chat";
import { Icon } from "meowtail/icons";
import { Inline, Button } from "meowtail";
import { Measure, Specimen, Specimens } from "./specimen";

export const ChatFrameStory = defineStory({
  id: "chat-frame",
  title: "Chat Frame · Header, messages and composer",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "ChatFrame",
  variant: "One conversation surface",
  description:
    "The frame is the conversation's outer surface: the header names it, the messages take the remaining height, and the composer keeps its own inset at the bottom.",
  render: () => (
    <Measure>
      <div style={{ height: "460px" }}>
        <ChatFrame>
          <ChatHeader title="Release checklist">
            <ChatHeaderControls>
              <ChatHeaderStatus>
                <ChatStatus presence="online">Connected</ChatStatus>
              </ChatHeaderStatus>
            </ChatHeaderControls>
          </ChatHeader>
          <MessageList aria-label="Release checklist conversation">
            <Message role="user" author="You">
              <p>What is left before we can tag the release?</p>
            </Message>
            <Message role="assistant" author="Assistant">
              <p>
                Two things: the changelog entry for the composer fix, and a final run of the browser
                tests on the release branch.
              </p>
            </Message>
          </MessageList>
          <PromptInput placeholder="Ask about the release…" />
        </ChatFrame>
      </div>
    </Measure>
  ),
});

export const ChatBubbleStory = defineStory({
  id: "chat-bubble",
  title: "Chat Bubble · Automatic, plain and filled surfaces",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "ChatBubble",
  variant: "Surfaces",
  description:
    "A bubble is only the reading surface of a message. Automatic follows the message role, plain reads like a document, and filled marks a message that stands apart.",
  render: () => (
    <Measure>
      <Specimens>
        <Specimen label="Automatic" note="The surface follows the role of the message around it.">
          <MessageList aria-label="Automatic bubbles">
            <Message role="user" author="You" surface="none">
              <ChatBubble>
                <p>Can you shorten the onboarding email?</p>
              </ChatBubble>
            </Message>
            <Message role="assistant" author="Assistant" surface="none">
              <ChatBubble>
                <p>Here is a version at half the length, keeping the three setup steps.</p>
              </ChatBubble>
            </Message>
          </MessageList>
        </Specimen>
        <Specimen label="Plain and filled" note="Chosen explicitly, whatever the role.">
          <MessageList aria-label="Plain and filled bubbles">
            <Message role="assistant" author="Assistant" surface="none">
              <ChatBubble variant="plain">
                <p>A plain bubble reads like part of the page.</p>
              </ChatBubble>
              <ChatBubble variant="filled">
                <p>A filled bubble sets one passage apart, such as a quoted draft.</p>
              </ChatBubble>
            </Message>
          </MessageList>
        </Specimen>
      </Specimens>
    </Measure>
  ),
});

export const MessageActionsStory = defineStory({
  id: "chat-message-actions",
  title: "Message Actions · Copy, retry and feedback",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "MessageActions",
  variant: "Actions under a reply",
  description:
    "The actions that belong to one message sit under it as a quiet row of icon buttons, each named for what it does to that message. They appear when the pointer rests on the message or focus enters it, and stay visible on touch screens.",
  render: () => (
    <Measure>
      <Specimen label="Under a reply" note="Point at the reply, or press Tab, to show its actions.">
        <MessageList aria-label="Message with actions">
          <Message role="assistant" author="Assistant">
            <p>
              The import fails because the package exports only its built files. Run the build once,
              then start the dev server again.
            </p>
            <MessageActionGroup>
              <MessageActions>
                <Button variant="quiet" size="icon" aria-label="Copy reply">
                  <Icon name="copy" />
                </Button>
                <Button variant="quiet" size="icon" aria-label="Regenerate reply">
                  <Icon name="refresh-cw" />
                </Button>
                <Button variant="quiet" size="icon" aria-label="Good reply">
                  <Icon name="thumbs-up" />
                </Button>
                <Button variant="quiet" size="icon" aria-label="Bad reply">
                  <Icon name="thumbs-down" />
                </Button>
              </MessageActions>
            </MessageActionGroup>
          </Message>
        </MessageList>
      </Specimen>
    </Measure>
  ),
});

export const ChatStatusStory = defineStory({
  id: "chat-status",
  title: "Chat Status · Connection and activity tones",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "ChatStatus",
  variant: "Tones",
  description:
    "A dot and a word say what the conversation is doing now. The host decides the state; the tone only paints it.",
  render: () => (
    <Specimens>
      <Specimen label="Tones">
        <Inline gap="group">
          <ChatStatus presence="online">Connected</ChatStatus>
          <ChatStatus presence="busy">Working</ChatStatus>
          <ChatStatus presence="waiting">Waiting for your answer</ChatStatus>
          <ChatStatus presence="error">Connection lost</ChatStatus>
          <ChatStatus presence="idle">Idle</ChatStatus>
        </Inline>
      </Specimen>
      <Specimen label="In a header" width="content">
        <ChatHeader title="Data import">
          <ChatHeaderControls>
            <ChatHeaderStatus>
              <ChatStatus presence="busy">Importing 3 of 12 files</ChatStatus>
            </ChatHeaderStatus>
          </ChatHeaderControls>
        </ChatHeader>
      </Specimen>
    </Specimens>
  ),
});
