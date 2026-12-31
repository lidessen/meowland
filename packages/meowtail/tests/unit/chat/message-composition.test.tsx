import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { createMeowtail } from "meowtail/registry";
import { ChatBubble, Message, ChatProcess, MessageFooter, MessageHeader } from "meowtail/chat";
import { Sources } from "meowtail/content";

test("message role travels through wrappers to independent bubbles without leaking to siblings", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const web = createWebRenderer(runtime);
  const Wrapped = () => (
    <div>
      <ChatBubble>User content</ChatBubble>
      <ChatBubble variant="plain">Supplemental content</ChatBubble>
    </div>
  );
  const view = [
    <Message role="user" author="You" surface="none">
      <MessageFooter>Not delivered</MessageFooter>

      <Wrapped />
    </Message>,
    <ChatBubble>Standalone content</ChatBubble>,
  ];
  const html = web.renderToHtml(view);
  const bubbles = html.match(/<div\b[^>]*data-slot="chat-bubble"[^>]*>/g) ?? [];
  expect(bubbles.map((bubble) => bubble.match(/data-chat-role="([^"]*)"/)?.[1])).toEqual([
    "user",
    "user",
    "assistant",
  ]);
  expect(html.match(/data-option-chat-bubble-variant="auto"/g)).toHaveLength(2);
  expect(html.match(/data-option-chat-bubble-variant="plain"/g)).toHaveLength(1);
  expect(html).toContain('data-slot="message-footer"');
  expect(html).toContain("Not delivered");
});

test("default messages retain a single automatic surface and datetime while custom header replaces metadata", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const web = createWebRenderer(runtime);
  const html = web.renderToHtml(
    <Message role="user" author="You" timestamp="14:20" dateTime="2026-09-21T14:20:00+08:00">
      Content
    </Message>,
  );
  expect(html.match(/data-slot="chat-bubble"/g)).toHaveLength(1);
  expect(html).toContain('data-chat-role="user"');
  expect(html).toContain('datetime="2026-09-21T14:20:00+08:00"');
  const custom = web.renderToHtml(
    <Message role="assistant" author="Assistant" surface="none">
      <MessageHeader>
        <strong>Custom identity</strong>
      </MessageHeader>
      Standalone content
    </Message>,
  );
  expect(custom).toContain("Custom identity");
  expect(custom).not.toContain('data-slot="message-meta"');
  expect(custom).not.toContain('data-slot="chat-bubble"');
});

test("process and sources retain native disclosures and reject unsafe source URLs", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const web = createWebRenderer(runtime);
  const html = web.renderToHtml([
    <ChatProcess summary="Investigation process" open>
      Details
    </ChatProcess>,
    <Sources
      variant="disclosure"
      items={[
        { title: "Specification", url: "https://example.com/spec" },
        { title: "Unsafe link", url: "javascript:alert(1)" },
      ]}
    />,
  ]);
  expect((html.match(/<details/g) ?? []).length).toBe(2);
  expect(html).toContain("<summary");
  expect(html).toContain('aria-hidden="true"');
  expect(html).toContain('href="https://example.com/spec"');
  expect(html).toContain('rel="noopener noreferrer"');
  expect(html).not.toContain("javascript:");
  expect(html).not.toContain("Unsafe link");
});
