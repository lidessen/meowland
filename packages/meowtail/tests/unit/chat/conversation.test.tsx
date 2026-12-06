import { expect, mock, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { createMeowtail } from "../../../src/registry";
import { Conversation } from "../../../src/chat/conversation";
import { createScrollAreaEngine } from "../../../src/internal/scroll-area";
import { conversationStyles } from "../../../src/theme/chat/conversation.styles";
import { scrollAreaStyles } from "../../../src/theme/components/scroll-area.styles";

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

test("scrollable attributes follow the viewport geometry and restore root state", () => {
  const attributes = new Map<string, string>([["data-scrollable-y", "original"]]);
  const root = {
    ownerDocument: { defaultView: {} },
    style: {
      getPropertyValue: () => "",
      getPropertyPriority: () => "",
      setProperty() {},
      removeProperty() {},
    },
    getAttribute: (name: string) => attributes.get(name) ?? null,
    setAttribute: (name: string, value: string) => attributes.set(name, value),
    removeAttribute: (name: string) => attributes.delete(name),
    toggleAttribute: (name: string, value: boolean) =>
      value ? attributes.set(name, "") : attributes.delete(name),
    addEventListener() {},
    removeEventListener() {},
  } as unknown as HTMLElement;
  const viewport = {
    scrollHeight: 200,
    clientHeight: 100,
    scrollWidth: 100,
    clientWidth: 100,
    scrollTop: 0,
    scrollLeft: 0,
    addEventListener() {},
    removeEventListener() {},
  } as unknown as HTMLElement;
  const engine = createScrollAreaEngine({ type: "auto", scrollHideDelay: 0, stickToEnd: false });
  const detachRoot = engine.attachRoot(root);
  const detachViewport = engine.attachViewport(viewport);
  expect(attributes.has("data-scrollable-y")).toBe(true);
  expect(attributes.has("data-scrollable-x")).toBe(false);
  Object.defineProperty(viewport, "scrollHeight", { value: 100 });
  Object.defineProperty(viewport, "scrollWidth", { value: 200 });
  engine.refresh();
  expect(attributes.has("data-scrollable-y")).toBe(false);
  expect(attributes.has("data-scrollable-x")).toBe(true);
  detachViewport();
  detachRoot();
  expect(attributes.get("data-scrollable-y")).toBe("original");
  expect(attributes.has("data-scrollable-x")).toBe(false);
  engine.dispose();
});

test("stick to end defers initial placement to an animation frame", () => {
  let frame: FrameRequestCallback | undefined;
  const viewport = {
    ownerDocument: {
      defaultView: {
        requestAnimationFrame: (callback: FrameRequestCallback) => {
          frame = callback;
          return 1;
        },
        cancelAnimationFrame() {},
      },
    },
    style: {
      getPropertyValue: () => "",
      getPropertyPriority: () => "",
      setProperty() {},
      removeProperty() {},
    },
    scrollHeight: 600,
    clientHeight: 200,
    scrollTop: 0,
    scrollLeft: 0,
    addEventListener() {},
    removeEventListener() {},
  } as unknown as HTMLElement;
  const engine = createScrollAreaEngine({ type: "auto", scrollHideDelay: 0, stickToEnd: true });
  const detach = engine.attachViewport(viewport);
  expect(viewport.scrollTop).toBe(0);
  expect(frame).toBeDefined();
  frame!(0);
  expect(viewport.scrollTop).toBe(400);
  detach();
  engine.dispose();
});

test("scrollable content uses the conversation gutter token", () => {
  expect(scrollAreaStyles.text).toContain("data-scrollable-y");
  expect(scrollAreaStyles.text).toContain("--scroll-area-gutter");
  expect(conversationStyles.text).toContain("--scroll-area-gutter");
});
