import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { unwrap } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import {
  ChatComposer,
  ChatComposerAttachments,
  ChatComposerTrailing,
  ChatComposerHint,
} from "../../../src/chat/composer";
import { ChatAttachments } from "../../../src/chat/attachments";
import { createMeowtail } from "meowtail";

test("composer places supplied attachments within the form without owning uploads", () => {
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <ChatComposer labels={{ input: "Work draft" }}>
      <ChatComposerAttachments>
        <span>Materials to send</span>
      </ChatComposerAttachments>

      <button type="button">Add materials</button>
    </ChatComposer>,
  );
  expect(html).toContain('aria-label="Work draft"');
  expect(html.indexOf("Materials to send")).toBeLessThan(html.indexOf("<textarea"));
  expect(html).not.toContain('type="file"');
});

test("draft images expose distinct preview and removal callbacks while sent images stay links", () => {
  const runtime = createRuntime();
  const actions = new Map<string, (event: Event) => void>();
  runtime.use({
    render: ({ vnode }, next) => {
      if (vnode.type === "button")
        actions.set(
          String(unwrap(vnode.props["aria-label"])),
          vnode.props.onClick as (event: Event) => void,
        );
      return next(vnode);
    },
  });
  const calls: string[] = [];
  const file = { id: "draft", name: "canvas.svg", mediaType: "image/svg+xml", url: "/canvas.svg" };
  const web = createWebRenderer(runtime);
  const draft = web.renderToHtml(
    <ChatAttachments
      items={[
        { ...file, onPreview: () => calls.push("preview"), onRemove: () => calls.push("remove") },
      ]}
    />,
  );
  expect(draft).toContain('aria-label="Preview canvas.svg"');
  expect(draft).toContain('aria-label="Remove canvas.svg"');
  expect(draft).not.toContain('href="/canvas.svg"');
  actions.get("Preview canvas.svg")!(new Event("click"));
  actions.get("Remove canvas.svg")!(new Event("click"));
  expect(calls).toEqual(["preview", "remove"]);
  const sent = web.renderToHtml(<ChatAttachments items={[file]} />);
  expect(sent).toContain('href="/canvas.svg"');
  expect(sent).not.toContain("Remove");
  expect(sent).not.toContain("<button");
});

test("composer keeps writing controls on one surface and its hint after the surface", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const html = createWebRenderer(runtime).renderToHtml(
    <ChatComposer labels={{ input: "Work draft" }}>
      <ChatComposerAttachments>
        <span>Materials to send</span>
      </ChatComposerAttachments>
      <ChatComposerTrailing>
        <span>Selected model</span>
      </ChatComposerTrailing>
      <ChatComposerHint id="work-draft-hint">Use Send to submit</ChatComposerHint>

      <button type="button">Add materials</button>
    </ChatComposer>,
  );
  expect(html).toContain('data-slot="chat-composer-surface"');
  expect(html.match(/data-slot="chat-composer-surface"/g)).toHaveLength(1);
  expect(html).toContain('aria-describedby="work-draft-hint"');
  expect(html).toMatch(/<\/button><\/div><\/div><span(?=[^>]*data-slot="chat-composer-hint")/);
  expect(html.indexOf("Materials to send")).toBeLessThan(html.indexOf("<textarea"));
  expect(html.indexOf("Selected model")).toBeLessThan(html.indexOf("Use Send to submit"));
  expect(html.endsWith("</span></form>")).toBe(true);
});
