import { expect, mock, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { createMeowtail } from "../../../src/registry";
import { Conversation } from "../../../src/chat/conversation";
import { createScrollAreaEngine } from "../../../src/internal/scroll-area";
import { conversationStyles } from "../../../src/theme/chat/conversation.styles";

test("SSR emits a labelled focusable viewport without invoking browser lifecycle", () => {
  const html = createWebRenderer(createRuntime({ plugins: [createMeowtail()] })).renderToHtml(
    <Conversation labels={{ viewport: "Project conversation" }}>
      <p>Existing content</p>
    </Conversation>,
  );
  expect(html).toContain('role="region" aria-label="Project conversation"');
  expect(html).toContain('tabindex="0"');
  expect(html).toContain('data-slot="conversation-viewport"');
  expect(html).toContain('data-meowcss-part="scroll-area-viewport"');
  expect(html).toContain("Existing content");
  expect(html).toContain("Back to latest message");
  expect(html).not.toContain("ref=");
});

test("scrolling to the end and resizing clamp to the available scroll range", () => {
  const scrollTo = mock(() => {});
  const viewport = {
    scrollHeight: 600,
    clientHeight: 200,
    scrollTop: 0,
    scrollLeft: 0,
    scrollTo,
    addEventListener() {},
    removeEventListener() {},
  } as unknown as HTMLElement;
  const engine = createScrollAreaEngine({ type: "auto", scrollHideDelay: 0, stickToEnd: false });
  const detach = engine.attachViewport(viewport);

  expect(engine.scrollToEnd()).toBe(true);
  expect(scrollTo).toHaveBeenLastCalledWith({ top: 400 });
  viewport.scrollTop = 500;
  engine.refresh();
  expect(viewport.scrollTop).toBe(400);
  Object.defineProperty(viewport, "scrollHeight", { value: 100 });
  expect(engine.scrollToEnd({ left: 1 })).toBe(true);
  expect(scrollTo).toHaveBeenLastCalledWith({ left: 1, top: 0 });
  detach();
  engine.dispose();
});

test("conversation content reserves space beside the scrollbar", () => {
  expect(conversationStyles.text).toMatch(
    /\[data-slot="conversation-content"\][^{]*\{[^}]*padding-inline-end:/,
  );
});
