import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
// Fragment is required by the classic JSX transform.
// eslint-disable-next-line no-unused-vars
import { Fragment } from "meowjsx";
import { derived } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import {
  ActionRail,
  ActionRailLeading,
  ActionRailSubmit,
  ActionRailTrailing,
  Button,
  ChatComposer,
  ChatComposerAttachments,
  ChatComposerHint,
  ChatComposerSubmitContent,
  ChatComposerTrailing,
  ChatMessage,
  ChatMessageAvatar,
  ChatMessageFooter,
  ChatMessageHeader,
  ChatTask,
  ChatTaskFooter,
  ChatToolCall,
  ChatToolCallDetail,
  ComposerPanel,
  ComposerPanelMeta,
  DescriptionItem,
  DescriptionItemTerm,
  Collapsible,
  CollapsibleSummary,
  EmptyState,
  EmptyStateAction,
  EmptyStateIllustration,
  NavigationRailItem,
  NavigationRailItemIndicator,
  PageFrame,
  PageFrameFooter,
  PageFrameHeader,
  PageFrameNotice,
  PageFrameToolbar,
  Sidebar,
  SidebarFooter,
  SidebarHeader,
  createMeowtail,
} from "../../../src/index";

function render(view: unknown) {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  return createWebRenderer(runtime).renderToHtml(view as never);
}
const inOrder = (html: string, ...texts: string[]) => {
  const positions = texts.map((text) => html.indexOf(text));
  expect(positions.every((position) => position >= 0)).toBe(true);
  expect(positions).toEqual([...positions].sort((a, b) => a - b));
};

test("PageFrame lays its chrome around the body whatever order the parts were written in", () => {
  const html = render(
    <PageFrame>
      <PageFrameFooter>Footer</PageFrameFooter>
      <p>Body</p>
      <PageFrameNotice>Notice</PageFrameNotice>
      <PageFrameHeader>Header</PageFrameHeader>
      <PageFrameToolbar>Toolbar</PageFrameToolbar>
    </PageFrame>,
  );
  inOrder(html, "Toolbar", "Header", "Notice", "Body", "Footer");
  expect(html).toContain('<div data-slot="page-frame-body"><p>Body</p></div>');
});

test("ChatMessage lifts its avatar, header and footer around the content", () => {
  const html = render(
    <ChatMessage role="assistant" author="Assistant">
      <ChatMessageFooter>Delivered</ChatMessageFooter>
      <p>Reply</p>
      <ChatMessageHeader>Custom header</ChatMessageHeader>
      <ChatMessageAvatar>AI</ChatMessageAvatar>
    </ChatMessage>,
  );
  inOrder(html, "AI", "Custom header", "Reply", "Delivered");
  expect(html).not.toContain('data-slot="chat-message-author"');
  expect(render(<ChatMessage role="user" author="Ada" />)).toContain(
    'data-slot="chat-message-author"',
  );
});

test("ChatTask and ChatToolCall lift a footer and a detail out of their content", () => {
  const task = render(
    <ChatTask title="Review">
      <ChatTaskFooter>Open</ChatTaskFooter>
      <p>Content</p>
    </ChatTask>,
  );
  inOrder(task, "Content", "Open");
  expect(render(<ChatTask title="Review" />)).toContain('<div data-slot="chat-task-footer"></div>');
  const call = render(
    <ChatToolCall tool="Read">
      <ChatToolCallDetail>Looked at three files</ChatToolCallDetail>
    </ChatToolCall>,
  );
  expect(call).toContain('<p data-slot="chat-tool-call-detail">Looked at three files</p>');
  expect(call).not.toContain('data-slot="chat-tool-call-body"');
});

test("ChatComposer describes its input by the hint part and honors an author id", () => {
  const generated = render(
    <ChatComposer>
      <ChatComposerHint>Enter to send</ChatComposerHint>
      <ChatComposerAttachments>Files</ChatComposerAttachments>
      <ChatComposerTrailing>Choices</ChatComposerTrailing>
      <ChatComposerSubmitContent>Go</ChatComposerSubmitContent>
    </ChatComposer>,
  );
  const id = generated.match(/aria-describedby="([^"]+)"/)?.[1];
  expect(id).toBeTruthy();
  expect(generated).toContain(
    `<span id="${id}" data-slot="chat-composer-hint">Enter to send</span>`,
  );
  inOrder(generated, "Files", "<textarea", "Choices", "Go", "Enter to send");
  const authored = render(
    <ChatComposer>
      <ChatComposerHint id="my-hint">Enter to send</ChatComposerHint>
    </ChatComposer>,
  );
  expect(authored).toContain('aria-describedby="my-hint"');
  expect(authored).toContain('id="my-hint"');
  const bare = render(<ChatComposer />);
  expect(bare).not.toContain("aria-describedby");
  expect(bare).toContain('data-slot="chat-composer-submit"');
});

test("ComposerPanel lifts its meta below the writing surface and passes the rest to the composer", () => {
  const html = render(
    <ComposerPanel>
      <ComposerPanelMeta>Facts</ComposerPanelMeta>
      <ChatComposerHint>Hint</ChatComposerHint>
    </ComposerPanel>,
  );
  inOrder(html, "composer-panel-surface", "Hint", "Facts");
});

test("DescriptionItem lifts its term in front of the value", () => {
  const html = render(
    <DescriptionItem>
      <p>Value</p>
      <DescriptionItemTerm>Term</DescriptionItemTerm>
    </DescriptionItem>,
  );
  expect(html).toContain('<dt data-slot="description-item-term">Term</dt>');
  inOrder(html, "<dt", "<dd", "Value");
});

test("NavigationRailItem keeps the default indicator unless the author composes one", () => {
  const plain = render(<NavigationRailItem>Home</NavigationRailItem>);
  expect(plain.match(/navigation-rail-item-indicator/g)).toHaveLength(1);
  const custom = render(
    <NavigationRailItem>
      Home
      <NavigationRailItemIndicator>•</NavigationRailItemIndicator>
    </NavigationRailItem>,
  );
  expect(custom.match(/navigation-rail-item-indicator/g)).toHaveLength(1);
  expect(custom).toContain("•");
});

test("a lifted part inside a wrapper element, Fragment or Signal throws and names its owner", () => {
  const message = "SidebarHeader must be a direct child of Sidebar";
  expect(() =>
    render(
      <Sidebar aria-label="Main">
        <div>
          <SidebarHeader>Header</SidebarHeader>
        </div>
      </Sidebar>,
    ),
  ).toThrow(message);
  expect(() =>
    render(
      <Sidebar aria-label="Main">
        <>
          <SidebarHeader>Header</SidebarHeader>
        </>
      </Sidebar>,
    ),
  ).toThrow(message);
  expect(() =>
    render(
      <Sidebar aria-label="Main">
        {derived(() => (
          <SidebarHeader>Header</SidebarHeader>
        ))}
      </Sidebar>,
    ),
  ).toThrow(message);
  expect(() =>
    render(
      <ChatComposer>
        <div>
          <ChatComposerHint>Hint</ChatComposerHint>
        </div>
      </ChatComposer>,
    ),
  ).toThrow("ChatComposerHint must be a direct child of ChatComposer");
  expect(() =>
    render(
      <ChatMessage role="user" author="Ada">
        <p>
          <ChatMessageFooter>Delivered</ChatMessageFooter>
        </p>
      </ChatMessage>,
    ),
  ).toThrow("ChatMessageFooter must be a direct child of ChatMessage");
  expect(() =>
    render(
      <DescriptionItem>
        <div>
          <DescriptionItemTerm>Term</DescriptionItemTerm>
        </div>
      </DescriptionItem>,
    ),
  ).toThrow("DescriptionItemTerm must be a direct child of DescriptionItem");
  expect(() =>
    render(
      <Collapsible>
        <div>
          <CollapsibleSummary>Summary</CollapsibleSummary>
        </div>
      </Collapsible>,
    ),
  ).toThrow("CollapsibleSummary must be a direct child of Collapsible");
  expect(() =>
    render(
      <NavigationRailItem>
        Home
        <span>
          <NavigationRailItemIndicator>•</NavigationRailItemIndicator>
        </span>
      </NavigationRailItem>,
    ),
  ).toThrow("NavigationRailItemIndicator must be a direct child of NavigationRailItem");
});

test("a lifted part outside its owner throws, and direct parts keep rendering", () => {
  expect(() => render(<SidebarFooter>Footer</SidebarFooter>)).toThrow(
    "SidebarFooter must be a direct child of Sidebar",
  );
  const html = render(
    <Sidebar aria-label="Main">
      <SidebarFooter>Footer</SidebarFooter>
      <p>Body</p>
      <SidebarHeader>Header</SidebarHeader>
    </Sidebar>,
  );
  inOrder(html, "Header", "Body", "Footer");
});

test("ActionRail and EmptyState throw for children they would drop, naming owner and parts", () => {
  const rail = "ActionRail renders only ActionRailLeading, ActionRailTrailing, ActionRailSubmit";
  expect(() =>
    render(
      <ActionRail>
        <Button>Stray</Button>
      </ActionRail>,
    ),
  ).toThrow(rail);
  expect(() =>
    render(
      <ActionRail>
        <div>
          <ActionRailSubmit>Send</ActionRailSubmit>
        </div>
      </ActionRail>,
    ),
  ).toThrow(rail);
  expect(() =>
    render(
      <ActionRail>
        <>
          <ActionRailLeading>Attach</ActionRailLeading>
        </>
      </ActionRail>,
    ),
  ).toThrow(rail);
  expect(() => render(<ActionRail>Loose text</ActionRail>)).toThrow(rail);
  expect(() =>
    render(
      <ActionRail>
        {derived(() => (
          <ActionRailTrailing>Selected</ActionRailTrailing>
        ))}
      </ActionRail>,
    ),
  ).toThrow(rail);

  const empty = "EmptyState renders only EmptyStateIllustration, EmptyStateAction";
  expect(() =>
    render(
      <EmptyState title="Nothing">
        <Button>Add</Button>
      </EmptyState>,
    ),
  ).toThrow(empty);
  expect(() =>
    render(
      <EmptyState title="Nothing">
        <div>
          <EmptyStateAction>Add</EmptyStateAction>
        </div>
      </EmptyState>,
    ),
  ).toThrow(empty);

  // Direct parts, omitted children and empty conditionals keep rendering.
  const html = render(
    <>
      <ActionRail>
        {false}
        {null}
        {undefined}
        <ActionRailLeading>Attach</ActionRailLeading>
        <ActionRailSubmit>Send</ActionRailSubmit>
      </ActionRail>
      <EmptyState title="Nothing">
        {false}
        <EmptyStateIllustration>Art</EmptyStateIllustration>
        <EmptyStateAction>Add</EmptyStateAction>
      </EmptyState>
      <EmptyState title="Plain" />
    </>,
  );
  inOrder(html, "Attach", "Send", "Art", "Nothing", "Add", "Plain");
});
