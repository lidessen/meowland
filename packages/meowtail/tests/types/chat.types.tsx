import { h, type Child, type ThemeRules } from "meowjsx";
import {
  PromptInput,
  Attachments,
  type AttachmentItem,
  ChatFrame,
  ChatHeader,
  ChatHeaderActions,
  ChatHeaderControls,
  ChatHeaderStatus,
  Message,
  MessageActionGroup,
  MessageActions,
  MessageList,
  ChatStatus,
  Tool,
  ToolDetail,
  PromptInputHint,
} from "../../src/chat";
import { Sources } from "../../src/content";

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
    <MessageList>
      <Message role="assistant" author="Assistant" timestamp="Just now">
        <p>One message</p>
        <Tool tool="search" status="success">
          <ToolDetail>Completed</ToolDetail>
        </Tool>
        <MessageActionGroup>
          <MessageActions>
            <button type="button">Copy</button>
          </MessageActions>
        </MessageActionGroup>
      </Message>
    </MessageList>
    <PromptInput placeholder="Input" onSubmit={(event) => event.preventDefault()}>
      <PromptInputHint>Enter to send</PromptInputHint>
    </PromptInput>
  </ChatFrame>
);

// @ts-expect-error ChatHeader needs a title.
const missingTitle = <ChatHeader />;

// @ts-expect-error ChatStatus requires visible content.
const missingStatusLabel = <ChatStatus />;

// @ts-expect-error Message needs a role and an author.
const missingMessageIdentity = <Message>Content</Message>;

const children: Child = chat;
const sources = (
  <Sources variant="disclosure" items={[{ title: "Document", url: "https://example.com" }]} />
);
const tool = <Tool tool="Read" status="running" collapsible />;
const unconfirmedTool = <Tool tool="Unconfirmed result" status="unknown" />;
const sourceRules = { sources: { summary: { className: "summary" } } } satisfies ThemeRules;
// @ts-expect-error A source must have a URL.
const invalidSource = <Sources variant="disclosure" items={[{ title: "Missing address" }]} />;
// @ts-expect-error Tool state is a finite lifecycle.
const invalidTool = <Tool tool="Read" status="magic" />;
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

const attachments: readonly AttachmentItem[] = [
  { id: "image", name: "cat.png", url: "/cat.png", mediaType: "image/png" },
  { id: "file", name: "notes.txt", url: "/notes.txt", mediaType: "text/plain", sizeBytes: 1024 },
];
const attachmentView: JSX.Element = <Attachments items={attachments} aria-label="Files" />;
const attachmentRules = {
  attachments: {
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
const missingItems = <Attachments />;
// @ts-expect-error Each item needs a URL.
const missingURL = <Attachments items={[{ id: "x", name: "x", mediaType: "text/plain" }]} />;
// @ts-expect-error Byte sizes must be numbers.
const invalidSize = <Attachments items={[{ ...attachments[0], sizeBytes: "1024" }]} />;
const invalidAttachmentRules = {
  attachments: {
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
