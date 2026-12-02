import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { createMeowtail } from "../../../src/registry";
import { Conversation } from "../../../src/chat/conversation";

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
