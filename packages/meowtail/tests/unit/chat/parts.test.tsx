import { expect, test } from "bun:test";
import { createRuntime, createThemePlugin, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { mountComponent } from "../components/mount";
import { createWebRenderer } from "meowjsx/web";
import {
  ChatAttachments,
  ChatComposer,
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
  type ChatMessageStatus,
  type PresenceStatus,
  createMeowtail,
  ChatMessageAvatar,
  ChatToolCallDetail,
  ChatComposerHint,
} from "meowtail";

test("real chat parts expose stable selectors while retaining caller markup", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const web = createWebRenderer(runtime);
  const view = (
    <ChatFrame className="host">
      <ChatHeader eyebrow="Chat" title="Assistant" description="Description">
        <ChatHeaderControls>
          <ChatHeaderStatus>
            <ChatStatus>Online</ChatStatus>
          </ChatHeaderStatus>
          <ChatHeaderActions>
            <button>Settings</button>
          </ChatHeaderActions>
        </ChatHeaderControls>
      </ChatHeader>
      <ChatMessageList>
        <ChatMessage role="assistant" author="Assistant" timestamp="12:00" status="streaming">
          <ChatMessageAvatar>A</ChatMessageAvatar>
          Hello
          <ChatToolCall tool="Read">
            <ChatToolCallDetail>Details</ChatToolCallDetail>
            Result
          </ChatToolCall>
          <ChatAttachments
            items={[
              { id: "image", name: "cat.png", url: "/cat.png", mediaType: "image/png" },
              {
                id: "file",
                name: "notes.txt",
                url: "/notes.txt",
                mediaType: "text/plain",
                sizeBytes: 1024,
              },
            ]}
          />
          <ChatMessageActionGroup>
            <ChatMessageActions>Copy</ChatMessageActions>
          </ChatMessageActionGroup>
        </ChatMessage>
      </ChatMessageList>
      <ChatComposer>
        <ChatComposerHint>Enter to send</ChatComposerHint>
      </ChatComposer>
    </ChatFrame>
  );
  const html = web.renderToHtml(view);
  for (const part of [
    "chat-frame",
    "chat-header",
    "chat-header-identity",
    "chat-header-eyebrow",
    "chat-header-title",
    "chat-header-description",
    "chat-header-status",
    "chat-header-actions",
    "chat-status",
    "chat-status-dot",
    "chat-status-label",
    "chat-message-list",
    "chat-message",
    "chat-message-avatar",
    "chat-message-body",
    "chat-message-meta",
    "chat-message-author",
    "chat-message-time",
    "chat-message-status",
    "chat-message-content",
    "chat-message-action-group",
    "chat-message-actions",
    "chat-tool-call",
    "chat-tool-call-header",
    "chat-tool-call-icon",
    "chat-tool-call-label",
    "chat-tool-call-status",
    "chat-tool-call-detail",
    "chat-tool-call-body",
    "chat-attachments",
    "chat-attachments-image",
    "chat-attachments-preview",
    "chat-attachments-file",
    "chat-attachments-icon",
    "chat-attachments-details",
    "chat-attachments-name",
    "chat-attachments-size",
    "chat-composer",
    "chat-composer-field",
    "chat-composer-input",
    "chat-composer-hint",
    "chat-composer-actions",
    "chat-composer-submit",
  ])
    expect(html).toContain(`data-slot="${part}"`);
  expect(html).toContain('class="host"');
  expect(html).toContain('<h2 data-slot="chat-header-title">Assistant</h2>');
  expect(html).toContain('role="status"');
  expect(html).toContain("data-chat-input");
  expect(html).toContain("Hello");
  expect(html).toContain("Result");
});

test("theme variants use original props while components retain semantic state", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const web = createWebRenderer(runtime);
  for (const role of ["user", "assistant", "system", "tool"] as const) {
    const html = web.renderToHtml(<ChatMessage role={role} author="Author" />);
    expect(html).toContain('data-chat-role="' + role + '"');
    expect(html).not.toMatch(/\bdata-(pending|streaming|error)\b/);
  }
  for (const presence of ["online", "busy", "waiting", "error", "idle"] as const) {
    const html = web.renderToHtml(<ChatStatus presence={presence}>Status</ChatStatus>);
    expect(html).toContain('data-presence="' + presence + '"');
  }
  for (const [state, label] of [
    ["running", "Running"],
    ["success", "Completed"],
    ["waiting", "Waiting"],
    ["error", "Error"],
  ] as const) {
    const html = web.renderToHtml(<ChatToolCall tool="Tool" status={state} />);
    expect(html).toContain('data-status="' + state + '"');
    expect(html).toContain(label);
  }
});

test("individual metadata parts can be themed without touching nested caller content", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const web = createWebRenderer(runtime);
  runtime.use(
    createThemePlugin({
      name: "host-author",
      resolve({ component }) {
        return component.component === "chat-message" && component.part === "author"
          ? { className: "custom-author" }
          : null;
      },
    }),
  );
  const html = web.renderToHtml(
    <ChatMessage role="user" author="Me" timestamp="12:00">
      <strong>Nested content</strong>
    </ChatMessage>,
  );
  expect(html).toContain(
    '<strong data-slot="chat-message-author" class="custom-author">Me</strong>',
  );
  expect(html).toContain('<time data-slot="chat-message-time">12:00</time>');
  expect(html).toContain("<strong>Nested content</strong>");
});

test("presence and message lifecycle change without replacing the message", async () => {
  const presence = signal<PresenceStatus>("idle");
  const status = signal<ChatMessageStatus>("pending");
  const view = mountComponent(
    <div>
      <ChatStatus presence={presence}>Assistant</ChatStatus>
      <ChatMessage
        role="assistant"
        author="Assistant"
        status={status}
        labels={{ error: "Interrupted" }}
      >
        Retained content
      </ChatMessage>
    </div>,
    createRuntime(),
  );
  try {
    const article = view.host.querySelector("article")!;
    const connection = view.host.querySelector("[data-presence]")!;
    expect(connection.getAttribute("data-presence")).toBe("idle");
    expect(article.hasAttribute("data-pending")).toBe(true);
    presence.value = "busy";
    status.value = "streaming";
    await Promise.resolve();
    expect(connection.getAttribute("data-presence")).toBe("busy");
    expect(article.hasAttribute("data-pending")).toBe(false);
    expect(article.hasAttribute("data-streaming")).toBe(true);
    status.value = "error";
    await Promise.resolve();
    expect(article.hasAttribute("data-error")).toBe(true);
    expect(article.textContent).toContain("Interrupted");
    status.value = "complete";
    await Promise.resolve();
    expect(view.host.querySelector("article")).toBe(article);
    expect(article.hasAttribute("data-error")).toBe(false);
    expect(article.textContent).toContain("Retained content");
  } finally {
    view.unmount();
  }
});
