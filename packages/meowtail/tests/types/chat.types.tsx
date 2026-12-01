import { h, type Child, type ThemeRules } from "meowjsx";
import {
  ChatComposer,
  ChatAttachments,
  type ChatAttachmentItem,
  ChatFrame,
  ChatHeader,
  ChatHeaderActions,
  ChatHeaderControls,
  ChatHeaderStatus,
  ChatMessage,
  ChatMessageActionGroup,
  ChatMessageActions,
  ChatMessageList,
  ChatStatus,
  ChatToolCall,
  ChatSources,
  ChatToolCallDetail,
  ChatComposerHint,
} from "../../src/index";

const chat: JSX.Element = (
  <ChatFrame>
    <ChatHeader title="Assistant" description="Optional description">
      <ChatHeaderControls>
        <ChatHeaderStatus>
          <ChatStatus presence="online">Online</ChatStatus>
        </ChatHeaderStatus>
        <ChatHeaderActions>
          <button type="button">Run</button>
        </ChatHeaderActions>
      </ChatHeaderControls>
    </ChatHeader>
    <ChatMessageList>
      <ChatMessage role="assistant" author="Assistant" timestamp="Just now">
        <p>One message</p>
        <ChatToolCall tool="search" status="success">
          <ChatToolCallDetail>Completed</ChatToolCallDetail>
        </ChatToolCall>
        <ChatMessageActionGroup>
          <ChatMessageActions>
            <button type="button">Copy</button>
          </ChatMessageActions>
        </ChatMessageActionGroup>
      </ChatMessage>
    </ChatMessageList>
    <ChatComposer placeholder="Input" onSubmit={(event) => event.preventDefault()}>
      <ChatComposerHint>Enter to send</ChatComposerHint>
    </ChatComposer>
  </ChatFrame>
);

// @ts-expect-error ChatHeader needs a title.
const missingTitle = <ChatHeader />;

// @ts-expect-error ChatStatus requires visible content.
const missingStatusLabel = <ChatStatus />;

// @ts-expect-error ChatMessage needs a role and an author.
const missingMessageIdentity = <ChatMessage>Content</ChatMessage>;

const children: Child = chat;
const sources = <ChatSources items={[{ title: "Document", url: "https://example.com" }]} />;
const tool = <ChatToolCall tool="Read" status="running" collapsible />;
const unconfirmedTool = <ChatToolCall tool="Unconfirmed result" status="unknown" />;
const sourceRules = { "chat-sources": { summary: { className: "summary" } } } satisfies ThemeRules;
// @ts-expect-error A source must have a URL.
const invalidSource = <ChatSources items={[{ title: "Missing address" }]} />;
// @ts-expect-error Tool state is a finite lifecycle.
const invalidTool = <ChatToolCall tool="Read" status="magic" />;
void sources;
void tool;
void unconfirmedTool;
void sourceRules;
void invalidSource;
void invalidTool;
void children;
void missingTitle;
void missingStatusLabel;
void missingMessageIdentity;

const attachments: readonly ChatAttachmentItem[] = [
  { id: "image", name: "cat.png", url: "/cat.png", mediaType: "image/png" },
  { id: "file", name: "notes.txt", url: "/notes.txt", mediaType: "text/plain", sizeBytes: 1024 },
];
const attachmentView: JSX.Element = <ChatAttachments items={attachments} aria-label="Files" />;
const attachmentRules = {
  "chat-attachments": {
    root: {},
    image: {},
    preview: {},
    file: {},
    icon: {},
    details: {},
    name: {},
    size: {},
  },
} satisfies ThemeRules;
// @ts-expect-error Items are required.
const missingItems = <ChatAttachments />;
// @ts-expect-error Each item needs a URL.
const missingURL = <ChatAttachments items={[{ id: "x", name: "x", mediaType: "text/plain" }]} />;
// @ts-expect-error Byte sizes must be numbers.
const invalidSize = <ChatAttachments items={[{ ...attachments[0], sizeBytes: "1024" }]} />;
const invalidAttachmentRules = {
  "chat-attachments": {
    // @ts-expect-error Only registered attachment parts are available.
    unknown: {},
  },
} satisfies ThemeRules;
void attachmentView;
void attachmentRules;
void missingItems;
void missingURL;
void invalidSize;
void invalidAttachmentRules;
