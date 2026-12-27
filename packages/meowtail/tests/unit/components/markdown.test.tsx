import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import type { SignalLike } from "meowjsx/renderer";
import { derived, signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { Markdown, createMeowtail, markdownBlocks, repairMarkdownTail } from "../../../src/index";
import { AssistantMarkdown } from "../../../src/chat/assistant-markdown";
import { mountComponent } from "./mount";

test("the streaming tail closes open emphasis and code and hides a half-typed link target", () => {
  expect(repairMarkdownTail("This is **bol")).toBe("This is **bol**");
  expect(repairMarkdownTail("a *b")).toBe("a *b*");
  expect(repairMarkdownTail("**bold *ital")).toBe("**bold *ital***");
  expect(repairMarkdownTail("para\n\n~~old")).toBe("para\n\n~~old~~");
  expect(repairMarkdownTail("run `npm i")).toBe("run `npm i`");
  expect(repairMarkdownTail("see [docs](https://exa")).toBe("see docs");
  // An opener with nothing after it yet is dropped rather than closed around nothing.
  expect(repairMarkdownTail("This is **")).toBe("This is");
});

test("the repair leaves ordinary text, code and finished syntax alone", () => {
  for (const text of [
    "5 * 3 = 15",
    "a ** b",
    "* item one\n* item tw",
    "snake_case_name",
    "array[0",
    "see [1] and [ ]",
    "a \\* b",
    "https://example.com/a*b",
    "<https://example.com/*>",
    "done **bold** and *x*",
    "```js\nconst a = **",
    "    indented *code",
    "``",
  ])
    expect(repairMarkdownTail(text)).toBe(text);
  // Markers inside a closed code span are code.
  expect(repairMarkdownTail("use `a*b` here")).toBe("use `a*b` here");
});

test("blocks take their element from the token, skip empty tokens and resolve late links", () => {
  const blocks = markdownBlocks(
    "# Title\n\nSee [x][ref].\n\n3. a\n4. b\n\n<script>alert(1)</script>\n\n```ts\nlet a\n```\n\n---\n\n[ref]: https://example.com",
  );
  expect(blocks.map((block) => block.key)).toEqual([
    "0:h1",
    "1:p",
    "2:ol:3",
    "3:p",
    "4:pre",
    "5:hr",
  ]);
  expect(blocks[1]!.html).toContain(
    '<a href="https://example.com/" target="_blank" rel="noreferrer">x</a>',
  );
  expect(blocks[2]!.start).toBe(3);
  // Raw HTML is text, wrapped in a paragraph of its own.
  expect(blocks[3]!.html).toBe("&lt;script&gt;alert(1)&lt;/script&gt;");
  expect(blocks[4]!.code).toEqual({ code: "let a", language: "ts" });
  expect(markdownBlocks("[x](javascript:alert(1))")[0]!.html).toBe("x");
});

function runtime() {
  const value = createRuntime();
  value.use(createMeowtail());
  return value;
}

test("blocks are direct children of the root and finished blocks keep their element", async () => {
  const text = signal("First paragraph.\n\nSecond");
  const streaming = signal(true);
  const mounted = mountComponent(<Markdown text={text} streaming={streaming} />, runtime());
  const root = mounted.host.querySelector('[data-slot="markdown"]')!;
  expect(root.getAttribute("aria-busy")).toBe("true");
  const first = root.children[0]!;
  const firstText = first.firstChild;
  expect(first.tagName).toBe("P");
  expect(first.getAttribute("data-slot")).toBe("markdown-block");

  text.value = "First paragraph.\n\nSecond **bold";
  await Promise.resolve();
  expect(root.children[0]).toBe(first);
  // Not rewritten: a selection inside the finished paragraph keeps its nodes.
  expect(first.firstChild).toBe(firstText);
  expect(root.children[1]!.innerHTML).toBe("Second <strong>bold</strong>");

  // A paragraph that becomes a list is a new element; the finished paragraph is untouched.
  text.value = "First paragraph.\n\n- one\n- two";
  streaming.value = false;
  await Promise.resolve();
  expect(root.children[0]).toBe(first);
  expect(root.children[1]!.tagName).toBe("UL");
  expect(root.hasAttribute("aria-busy")).toBe(false);
  mounted.unmount();
});

test("renderCode draws fences once per mount and follows the streaming code", async () => {
  const text = signal("```js\nlet a");
  let mounts = 0;
  const mounted = mountComponent(
    <Markdown
      text={text}
      renderCode={(block) => {
        mounts += 1;
        return h(
          "output",
          {},
          derived(() => `${block.value.language}:${block.value.code}`),
        );
      }}
    />,
    runtime(),
  );
  text.value = "```js\nlet a = 1\n```";
  await Promise.resolve();
  expect(mounts).toBe(1);
  expect(mounted.host.querySelector("output")!.textContent).toBe("js:let a = 1");
  mounted.unmount();
});

test("static output keeps the Assistant content policy", () => {
  const output = createWebRenderer(runtime()).renderToHtml(
    <Markdown
      text={"<img src=x onerror=alert(1)> ![a](https://x/y.png) [ok](https://example.com)"}
    />,
  );
  expect(output).not.toContain("<img");
  expect(output).toContain('href="https://example.com/"');
});

test("Assistant text draws fences with the shared CodeBlock, like its code parts", () => {
  const output = createWebRenderer(runtime()).renderToHtml(
    <AssistantMarkdown text={"Run this:\n\n```ts\nlet a = 1\n```"} />,
  );
  expect(output).toContain('data-slot="code-block"');
  // The renderer's own fence markup is replaced, not kept beside it.
  expect(output).not.toContain('<pre><code class="language-ts">');
  expect(output).toContain("let a = 1");
});

test("streaming standalone task marker preserves its text until item text arrives", async () => {
  const text = signal("- [x]");
  const streaming = signal(true);
  const mounted = mountComponent(<Markdown text={text} streaming={streaming} />, runtime());
  const root = mounted.host.querySelector('[data-slot="markdown"]')!;

  expect(root.querySelector("ul > li")?.textContent?.trim()).toBe("[x]");
  expect(root.querySelector('input[type="checkbox"]')).toBeNull();

  text.value = "- [x] ";
  await Promise.resolve();
  expect(root.querySelector("ul > li")?.textContent?.trim()).toBe("[x]");
  expect(root.querySelector('input[type="checkbox"]')).toBeNull();

  text.value = "- [x] Ship release\n- [ ] Verify docs";
  streaming.value = false;
  await Promise.resolve();
  const items = [...root.querySelectorAll("ul > li")];
  expect(items).toHaveLength(2);
  const checkboxes = items.map((item) =>
    item.querySelector<HTMLInputElement>('input[type="checkbox"]'),
  );
  expect(checkboxes.map((box) => [box?.checked, box?.disabled])).toEqual([
    [true, true],
    [false, true],
  ]);
  expect(items.map((item) => item.textContent?.trim())).toEqual(["Ship release", "Verify docs"]);
  mounted.unmount();
});

test("GFM nested lists and task items preserve list hierarchy and states", () => {
  const mounted = mountComponent(
    <Markdown
      text={
        "1. First\n   - Alpha\n   - Beta\n2. Second\n\n- [x] Parent\n  - [ ] Child todo\n  - [x] Child done"
      }
    />,
    runtime(),
  );
  const root = mounted.host.querySelector('[data-slot="markdown"]')!;

  const orderedItems = [...root.querySelectorAll(":scope > ol > li")];
  expect(orderedItems).toHaveLength(2);
  expect(orderedItems[0]!.firstChild?.textContent?.trim()).toBe("First");
  expect(
    [...orderedItems[0]!.querySelectorAll(":scope > ul > li")].map((li) => li.textContent?.trim()),
  ).toEqual(["Alpha", "Beta"]);
  expect(orderedItems[1]!.textContent?.trim()).toBe("Second");

  const parentTask = root.querySelector(":scope > ul > li")!;
  const parentBox = parentTask.querySelector<HTMLInputElement>(':scope > input[type="checkbox"]');
  expect([parentBox?.checked, parentBox?.disabled]).toEqual([true, true]);
  expect(parentTask.childNodes[1]?.textContent?.trim()).toBe("Parent");
  const childTasks = [...parentTask.querySelectorAll(":scope > ul > li")];
  expect(
    childTasks.map((item) => {
      const box = item.querySelector<HTMLInputElement>('input[type="checkbox"]');
      return [box?.checked, box?.disabled, item.textContent?.trim()];
    }),
  ).toEqual([
    [false, true, "Child todo"],
    [true, true, "Child done"],
  ]);
  mounted.unmount();
});

test("nested blockquotes and links preserve structure and safe navigation", () => {
  const mounted = mountComponent(
    <Markdown
      text={
        "> Outer line\n>\n> > Nested line\n> > See [docs](https://example.com/a(b)) and [mail](mailto:hi@example.com) and [blocked](javascript:alert(1))."
      }
    />,
    runtime(),
  );
  const root = mounted.host.querySelector('[data-slot="markdown"]')!;
  const outer = root.querySelector(":scope > blockquote")!;
  const inner = outer.querySelector("blockquote")!;
  expect(outer.textContent).toContain("Outer line");
  expect(inner.textContent).toContain("Nested line");
  expect(inner.textContent).toContain("blocked");

  const links = [...inner.querySelectorAll("a")];
  expect(
    links.map((link) => ({
      text: link.textContent,
      href: link.getAttribute("href"),
      target: link.getAttribute("target"),
      rel: link.getAttribute("rel"),
    })),
  ).toEqual([
    {
      text: "docs",
      href: "https://example.com/a(b)",
      target: "_blank",
      rel: "noreferrer",
    },
    {
      text: "mail",
      href: "mailto:hi@example.com",
      target: "_blank",
      rel: "noreferrer",
    },
  ]);
  mounted.unmount();
});

test("streaming half-typed link hides its target until the link closes", async () => {
  const text = signal("See [docs](https://example.com/gu");
  const streaming = signal(true);
  const mounted = mountComponent(<Markdown text={text} streaming={streaming} />, runtime());
  const root = mounted.host.querySelector('[data-slot="markdown"]')!;

  expect(root.textContent?.trim()).toBe("See docs");
  expect(root.querySelector("a")).toBeNull();

  text.value = "See [docs](https://example.com/guide)";
  streaming.value = false;
  await Promise.resolve();
  const link = root.querySelector("a")!;
  expect(link.textContent).toBe("docs");
  expect(link.getAttribute("href")).toBe("https://example.com/guide");
  expect(link.getAttribute("target")).toBe("_blank");
  expect(link.getAttribute("rel")).toBe("noreferrer");
  mounted.unmount();
});

test("Markdown tracks external SignalLike text and streaming, preserves blocks and cleans up", async () => {
  const make = <T,>(current: T) => {
    const listeners = new Set<(value: T) => void>();
    const source: SignalLike<T> = {
      get value() {
        return current;
      },
      subscribe(listener) {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
    };
    const set = (next: T) => {
      current = next;
      for (const listener of listeners) listener(next);
    };
    return { source, listeners, set };
  };
  const text = make("First paragraph.\n\nSecond **bol");
  const streaming = make(true);
  const mounted = mountComponent(
    <Markdown text={text.source} streaming={streaming.source} />,
    runtime(),
  );
  const root = mounted.host.querySelector('[data-slot="markdown"]')!;
  const first = root.children[0]!;
  const firstText = first.firstChild;

  expect(root.getAttribute("aria-busy")).toBe("true");
  expect(root.children[1]!.innerHTML).toBe("Second <strong>bol</strong>");

  text.set("First paragraph.\n\nSecond **bold");
  await Promise.resolve();
  expect(root.children[0]).toBe(first);
  expect(first.firstChild).toBe(firstText);
  expect(root.children[1]!.innerHTML).toBe("Second <strong>bold</strong>");

  streaming.set(false);
  await Promise.resolve();
  expect(root.hasAttribute("aria-busy")).toBe(false);
  expect(root.children[0]).toBe(first);
  expect(first.firstChild).toBe(firstText);
  expect(root.children[1]!.textContent).toBe("Second **bold");

  mounted.unmount();
  expect([text.listeners.size, streaming.listeners.size]).toEqual([0, 0]);
});
