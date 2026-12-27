import { expect, test } from "bun:test";
import { createRuntime, h, type Child, type Props } from "meowjsx";
import type { SignalLike } from "meowjsx/renderer";
import { isSignal, signal, type ReadableSignal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import {
  Terminal,
  TerminalTitle,
  terminalSpans,
  terminalWindow,
} from "../../../src/components/terminal";
import {
  CodeBlock,
  CodeBlockHeading,
  CodeBlockTitle,
  codeBlockDiffText,
} from "../../../src/components/code-block";
import { SearchResults, searchResultsText } from "../../../src/components/search-results";
import { createMeowtail } from "../../../src/registry";
import { mountComponent } from "./mount";

function mount(node: Child) {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  return mountComponent(node, runtime);
}

const lineNodes = (root: Element) => [...root.querySelectorAll("[data-slot='terminal-line']")];
const spanNodes = (line: Element) => [...line.querySelectorAll("[data-slot='terminal-span']")];
const textNode = (el: Element) =>
  [...el.childNodes].find((node) => node.nodeType === Node.TEXT_NODE) ?? null;
const firstElementChild = (el: Element) =>
  [...el.childNodes].find((node) => node.nodeType === Node.ELEMENT_NODE) ?? null;
const flush = () => Promise.resolve();

test("output cap keeps head and tail, with a native expandable middle", () => {
  expect(terminalWindow(23, 16)).toEqual({ head: 8, tail: 8, hidden: 7 });
  expect(terminalWindow(23, Infinity).hidden).toBe(0);
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <Terminal rows={Array.from({ length: 23 }, (_, i) => String(i))} copyText="raw">
      <TerminalTitle>{"result"}</TerminalTitle>
    </Terminal>,
  );
  expect(html).toContain("<details");
  expect(html).toContain("Show the 7 hidden middle lines");
  expect(html).toContain("Hide the middle lines");
});

test("output copy retains raw payload independently of cap and deduplicates pending requests", async () => {
  for (const failure of [false, true]) {
    const runtime = createRuntime();
    let button: Props = {};
    runtime.use({
      render({ vnode }, next) {
        if (vnode.type === "button") button = vnode.props;
        return next(vnode);
      },
    });
    const values: string[] = [];
    const raw = "\u001b[31m  raw\nline  \n";
    createWebRenderer(runtime).renderToHtml(
      <Terminal
        rows={["display"]}
        copyText={raw}
        onCopy={async (text) => {
          values.push(text);
          if (failure) throw new Error("denied");
        }}
      >
        <TerminalTitle>{"test"}</TerminalTitle>
      </Terminal>,
    );
    const copy = button.onClick as () => Promise<void>;
    const pending = copy();
    await copy();
    await pending;
    expect(values).toEqual([raw]);
  }
});

test("a file window keeps its first line number and escapes payload markup", () => {
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <CodeBlock
      totalLines={100}
      startLine={42}
      showLineNumbers
      highlightLines={[42]}
      code="<script>  text"
    />,
  );
  expect(html).toContain("Showing 1 / 100 lines");
  expect(html).toContain('data-line-number="42"');
  expect(html).toContain('data-highlighted="true"');
  expect(html).toContain("&lt;script&gt;  text");
});

test("semantic diff and search copy preserve signs, paths and line numbers", () => {
  const files = [
    {
      path: "a.ts",
      lines: [
        { kind: "removed" as const, text: "  old" },
        { kind: "added" as const, text: "  new" },
      ],
    },
  ];
  expect(codeBlockDiffText(files)).toBe("a.ts\n-  old\n+  new");
  const html = createWebRenderer(createRuntime()).renderToHtml(<CodeBlock diff={files} />);
  expect(html).toContain('data-diff-kind="added"');
  expect(html).toContain('data-diff-kind="removed"');
  const props = {
    kind: "matches" as const,
    total: 9,
    truncated: true,
    files: [{ path: "a.ts", matches: [{ lineNumber: 42, line: "  match" }] }],
  };
  expect(searchResultsText(props)).toBe("a.ts\n42:   match");
  expect(createWebRenderer(createRuntime()).renderToHtml(<SearchResults {...props} />)).toContain(
    "results truncated",
  );
});

test("terminal SGR state crosses lines, resets and preserves unsupported controls", () => {
  const rows = terminalSpans("\u001b[31;1mred\nred\u001b[0m plain\n");
  expect(rows).toHaveLength(2);
  expect(rows.flat().find((span) => span.text === "red")).toEqual({
    text: "red",
    color: 31,
    bold: true,
  });
  expect(rows[1]!.find((span) => span.text === " plain")?.color).toBeUndefined();
  expect(
    terminalSpans("\u001b[38;5;12mtext")
      .flat()
      .map((span) => span.text)
      .join(""),
  ).toBe("\u001b[38;5;12mtext");
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const html = createWebRenderer(runtime).renderToHtml(
    <Terminal command="echo a" output={"\u001b[31;1ma\nb\u001b[0m plain\n"} />,
  );
  expect(html).toContain("Unknown exit status");
  expect(html).not.toContain("Completed");
  expect(html.match(/data-slot="terminal-line"/g)).toHaveLength(2);
  expect(html.match(/data-ansi-color="31"/g)).toHaveLength(2);
  expect(html.match(/data-ansi-bold="true"/g)).toHaveLength(2);
  expect(html).toContain("> plain</span>");
});

test("terminal presents one truthful call state and preserves multiline prompt whitespace", () => {
  const html = (props: Parameters<typeof Terminal>[0]) => {
    const runtime = createRuntime();
    runtime.use(createMeowtail());
    return createWebRenderer(runtime).renderToHtml(<Terminal {...props} />);
  };
  const running = html({
    command: "cd src\n  echo  spaced\n",
    cwd: "/workspace/meowland",
    running: true,
  });
  expect(running).toContain('data-status="running"');
  expect(running).toContain('data-terminal-body="false"');
  expect(running).toContain('title="/workspace/meowland"');
  expect(running).toContain('data-slot="terminal-cwd">meowland');
  expect(running).toContain("  echo  spaced");
  expect(running.match(/data-slot="terminal-run-state"/g)).toHaveLength(1);
  expect(running.match(/data-slot="terminal-prompt-line"/g)).toHaveLength(2);
  const settled = html({ command: "echo done", exitCode: 0, output: "done\n" });
  expect(settled).toContain('data-status="success"');
  const stopped = html({ command: "sleep 30", exitCode: 0, signal: "SIGTERM" });
  expect(stopped).toContain('data-status="error"');
  expect(stopped).toContain("Signal SIGTERM");
  const unknown = html({ command: "echo result", output: "result\n" });
  expect(unknown).toContain('data-status="warning"');
  expect(unknown).toContain("Unknown exit status");
  expect(unknown).not.toContain('data-status="success"');
});

test("TerminalTitle render forwards bindings while the default copy remains", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const html = createWebRenderer(runtime).renderToHtml(
    <Terminal rows={["Row"]} copyText="Row">
      <TerminalTitle render={(props) => <h3 {...props} />}>Output</TerminalTitle>
    </Terminal>,
  );
  expect(html).toContain('<h3 data-slot="terminal-title">Output</h3>');
  expect(html).toContain('data-slot="terminal-actions"');
  expect(html).toContain(">Copy</button>");
});

test("a file window keeps its path title with the line count, folds its middle and an empty diff says so", () => {
  const render = (node: unknown) => createWebRenderer(createRuntime()).renderToHtml(node as never);
  const code = Array.from({ length: 24 }, (_, i) => `const item${i} = ${i};`).join("\n");
  const html = render(
    <CodeBlock code={code} startLine={41} totalLines={120} showLineNumbers>
      <CodeBlockHeading>
        <CodeBlockTitle>src/main.ts</CodeBlockTitle>
      </CodeBlockHeading>
    </CodeBlock>,
  );
  expect(html).toContain("src/main.ts");
  expect(html).toContain("Showing 24 / 120 lines");
  expect(html).toContain("Show the 8 hidden middle lines");
  expect(html).not.toContain("Show the 8 hidden middle lines".replace("8", "0"));
  // Code without a window is not capped.
  expect(render(<CodeBlock code={code} />)).not.toContain("hidden middle lines");
  expect(render(<CodeBlock diff={[]} />)).toContain("No content");
  expect(render(<CodeBlock diff={[]} labels={{ empty: "No changes" }} />)).toContain("No changes");
});

test("terminal preserves nodes and skips unchanged span lists while streaming", async () => {
  const output = signal("\u001b[32mok\u001b[0m first\nprogress 1\n");
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const spanLists: ReadableSignal<unknown>[] = [];
  runtime.use({
    render({ vnode }, next) {
      const child = vnode.props.children;
      if (
        vnode.componentPart?.part === "line" &&
        child &&
        typeof child === "object" &&
        "items" in child &&
        isSignal(child.items)
      )
        spanLists.push(child.items);
      return next(vnode);
    },
  });
  const view = mountComponent(<Terminal output={output} />, runtime);
  expect(spanLists).toHaveLength(2);
  let spanUpdates = 0;
  const stop = spanLists.map((spans) => spans.subscribe(() => spanUpdates++));
  const [line0, line1] = lineNodes(view.host);
  const line0Spans = spanNodes(line0!);
  const line0Texts = line0Spans.map(textNode);
  const [span1] = spanNodes(line1!);
  const text1 = textNode(span1!)!;

  // Append and trailing newline keep existing rows, spans and text nodes intact.
  output.value = "\u001b[32mok\u001b[0m first\nprogress 1\nthird";
  await flush();
  expect(spanUpdates).toBe(0);
  const appended = lineNodes(view.host);
  expect(appended).toHaveLength(3);
  expect(appended[0]).toBe(line0!);
  expect(appended[1]).toBe(line1!);
  line0Spans.forEach((span, index) => {
    expect(spanNodes(appended[0]!)[index]).toBe(span);
    expect(textNode(span)).toBe(line0Texts[index]!);
  });
  expect(spanNodes(line1!)[0]).toBe(span1!);
  expect(textNode(span1!)).toBe(text1);
  const line2 = appended[2]!;
  output.value = `${output.value}\n`;
  await flush();
  expect(lineNodes(view.host)[2]).toBe(line2);

  // Tail replacement and cross-line SGR propagation/reset update nodes in place.
  output.value = "\u001b[31;1mheader\nprogress 2";
  await flush();
  expect(spanUpdates).toBe(2);
  expect(lineNodes(view.host)[0]).toBe(line0!);
  expect(lineNodes(view.host)[1]).toBe(line1!);
  expect(spanNodes(line1!)[0]).toBe(span1!);
  expect(textNode(span1!)).toBe(text1);
  expect(text1.textContent).toBe("progress 2");
  expect(span1!.getAttribute("data-ansi-color")).toBe("31");
  expect(span1!.getAttribute("data-ansi-bold")).toBe("true");

  output.value = "\u001b[31;1mheader\u001b[0m\nprogress 2\u001b[33m!\u001b[0m";
  await flush();
  expect(spanNodes(line1!)[0]).toBe(span1!);
  expect(textNode(span1!)).toBe(text1);
  expect(span1!.hasAttribute("data-ansi-color")).toBe(false);
  expect(span1!.hasAttribute("data-ansi-bold")).toBe(false);
  expect(spanNodes(line1!)[1]!.getAttribute("data-ansi-color")).toBe("33");
  expect(spanNodes(line1!)[1]!.textContent).toBe("!");
  stop.forEach((unsubscribe) => unsubscribe());
  view.unmount();
});

test("terminal handles duplicate lines, clearing and resuming", async () => {
  const output = signal("same\nsame\nsame");
  const view = mount(<Terminal output={output} labels={{ empty: "Waiting" }} />);
  const body = view.host.querySelector("[data-slot='terminal-body']")!;
  const duplicates = lineNodes(view.host);
  expect(duplicates).toHaveLength(3);
  expect(new Set(duplicates).size).toBe(3);

  output.value = "";
  await flush();
  expect(lineNodes(view.host)).toHaveLength(0);
  expect(body.textContent).toContain("Waiting");

  output.value = "fresh 1\nfresh 2";
  await flush();
  expect(lineNodes(view.host).map((node) => node.textContent)).toEqual(["fresh 1", "fresh 2"]);
  expect(body.textContent).not.toContain("Waiting");
  view.unmount();
});

test("terminal preserves head, middle and tail identity while folding and copies full output", async () => {
  const lines = (count: number) =>
    Array.from({ length: count }, (_, i) => `\u001b[32mline-${i}\u001b[0m`).join("\n");
  const copied: string[] = [];
  const output = signal(lines(4));
  const view = mount(
    <Terminal
      output={output}
      maxLines={4}
      onCopy={async (text) => {
        copied.push(text);
      }}
    />,
  );
  const fold = view.host.querySelector<HTMLDetailsElement>("[data-slot='terminal-fold']")!;
  const toggle = view.host.querySelector("[data-fold-closed]")!;
  const copyButton = view.host.querySelector<HTMLButtonElement>("[data-slot='terminal-actions']")!;
  const initial = lineNodes(view.host);
  expect(fold.hidden).toBe(true);

  output.value = lines(6);
  await flush();
  expect(fold.hidden).toBe(false);
  expect(toggle.textContent).toBe("Show the 2 hidden middle lines");
  const folded6 = lineNodes(view.host);
  expect(folded6[0]).toBe(initial[0]!);
  expect(folded6[1]).toBe(initial[1]!);
  const middle6 = lineNodes(fold);
  const tail6 = folded6.slice(4);

  fold.open = true;
  output.value = lines(7);
  await flush();
  expect(fold.open).toBe(true);
  expect(toggle.textContent).toBe("Show the 3 hidden middle lines");
  const folded7 = lineNodes(view.host);
  expect(folded7[0]).toBe(initial[0]!);
  expect(folded7[1]).toBe(initial[1]!);
  expect(lineNodes(fold)[0]).toBe(middle6[0]!);
  expect(lineNodes(fold)[1]).toBe(middle6[1]!);
  expect(folded7[5]).toBe(tail6[1]!);

  copyButton.click();
  await flush();
  expect(copied).toEqual([output.value]);

  output.value = lines(3);
  await flush();
  expect(fold.hidden).toBe(true);
  expect(lineNodes(view.host)[0]).toBe(initial[0]!);
  expect(lineNodes(view.host)[1]).toBe(initial[1]!);
  view.unmount();
});

test("terminal supports dynamic custom rows with identity, duplicates, folding and clear", async () => {
  const badge = <span className="badge">custom</span>;
  const rows = signal<readonly Child[]>(["alpha", badge, "same", "same"]);
  const view = mount(<Terminal rows={rows} maxLines={4} />);
  const initial = lineNodes(view.host);
  expect(new Set(initial).size).toBe(4);
  const badgeNode = firstElementChild(initial[1]!)!;

  rows.value = ["alpha-updated", badge, "same", "same", "tail"];
  await flush();
  const folded = lineNodes(view.host);
  expect(folded).toHaveLength(5);
  expect(folded[0]).toBe(initial[0]!);
  expect(folded[0]!.textContent).toBe("alpha-updated");
  expect(folded[1]).toBe(initial[1]!);
  expect(firstElementChild(folded[1]!)).toBe(badgeNode);
  expect(view.host.querySelector<HTMLDetailsElement>("[data-slot='terminal-fold']")!.hidden).toBe(
    false,
  );

  rows.value = [];
  await flush();
  expect(lineNodes(view.host)).toHaveLength(0);
  expect(view.host.querySelector("[data-slot='terminal-body']")!.textContent).toContain(
    "No content",
  );
  view.unmount();
});

test("terminal tracks an external SignalLike output source and unsubscribes on unmount", async () => {
  let current = "first\nsecond";
  let subscriptions = 0;
  const listeners = new Set<(value: string) => void>();
  const output: SignalLike<string> = {
    get value() {
      return current;
    },
    subscribe(listener) {
      subscriptions++;
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
  const emit = (next: string) => {
    current = next;
    for (const listener of listeners) listener(next);
  };
  const view = mount(<Terminal command="run" running output={output} />);
  expect(listeners.size).toBe(1);
  const [line0, line1] = lineNodes(view.host);
  const [span1] = spanNodes(line1!);
  const text1 = textNode(span1!)!;

  emit("first\nsecond more\nthird");
  await flush();
  expect(lineNodes(view.host)[0]).toBe(line0!);
  expect(lineNodes(view.host)[1]).toBe(line1!);
  expect(spanNodes(line1!)[0]).toBe(span1!);
  expect(textNode(span1!)).toBe(text1);
  expect(text1.textContent).toBe("second more");
  expect(lineNodes(view.host)[2]!.textContent).toBe("third");

  view.unmount();
  expect(subscriptions).toBe(1);
  expect(listeners.size).toBe(0);
});
