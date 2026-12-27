import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h, type Child, type Props } from "meowjsx";
import type { SignalLike } from "meowjsx/renderer";
import { signal } from "meowjsx/signal";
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

const dom = new Window() as unknown as Record<string, unknown>;
for (const key of ["document", "HTMLElement", "Element", "Node", "MutationObserver"]) {
  Object.defineProperty(globalThis, key, { value: dom[key], configurable: true, writable: true });
}

function mount(node: unknown) {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const host = document.createElement("div");
  document.body.append(host);
  const mounted = createWebRenderer(runtime).render(node as never, host);
  return {
    host,
    unmount() {
      mounted.unmount();
      host.remove();
    },
  };
}

function lineNodes(root: Element) {
  return [...root.querySelectorAll("[data-slot='terminal-line']")];
}

function spanNodes(line: Element) {
  return [...line.querySelectorAll("[data-slot='terminal-span']")];
}

function textNode(element: Element) {
  return [...element.childNodes].find((node) => node.nodeType === Node.TEXT_NODE) ?? null;
}

function firstElementChild(element: Element) {
  return [...element.childNodes].find((node) => node.nodeType === Node.ELEMENT_NODE) ?? null;
}

function flush() {
  return Promise.resolve();
}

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
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <Terminal command="echo a" output="a\n" />,
  );
  expect(html).toContain("Unknown exit status");
  expect(html).not.toContain("Completed");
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

test("terminal preserves unchanged row, span and text DOM nodes during streaming append", async () => {
  const output = signal("\u001b[32mok\u001b[0m first\nsecond\n");
  const view = mount(<Terminal output={output} />);
  const initialLines = lineNodes(view.host);
  expect(initialLines).toHaveLength(2);
  const [line0, line1] = initialLines;
  const line0Spans = spanNodes(line0!);
  const line0TextNodes = line0Spans.map((span) => textNode(span));
  const line1Spans = spanNodes(line1!);
  const line1TextNodes = line1Spans.map((span) => textNode(span));
  expect(line0TextNodes.every((node) => node !== null)).toBe(true);
  expect(line1TextNodes.every((node) => node !== null)).toBe(true);

  output.value = "\u001b[32mok\u001b[0m first\nsecond\nthird";
  await flush();
  const afterAppend = lineNodes(view.host);
  expect(afterAppend).toHaveLength(3);
  expect(afterAppend[0]).toBe(line0!);
  expect(afterAppend[1]).toBe(line1!);
  line0Spans.forEach((span, index) => {
    expect(spanNodes(afterAppend[0]!)[index]).toBe(span);
    expect(textNode(span)).toBe(line0TextNodes[index]!);
  });
  line1Spans.forEach((span, index) => {
    expect(spanNodes(afterAppend[1]!)[index]).toBe(span);
    expect(textNode(span)).toBe(line1TextNodes[index]!);
  });
  expect(afterAppend[2]!.textContent).toBe("third");

  // Appending a trailing newline preserves all parsed rows and nodes.
  const line2 = afterAppend[2]!;
  const line2Spans = spanNodes(line2);
  const line2Text = textNode(line2Spans[0]!);
  output.value = "\u001b[32mok\u001b[0m first\nsecond\nthird\n";
  await flush();
  expect(lineNodes(view.host)[2]).toBe(line2);
  expect(spanNodes(lineNodes(view.host)[2]!)[0]).toBe(line2Spans[0]!);
  expect(textNode(line2Spans[0]!)).toBe(line2Text!);
  view.unmount();
});

test("terminal updates tail line in place, handles cross-line ANSI state and duplicate lines", async () => {
  const output = signal("header\nprogress 1\n");
  const view = mount(<Terminal output={output} />);
  const [line0, line1] = lineNodes(view.host);
  const [span0] = spanNodes(line0!);
  const [span1] = spanNodes(line1!);
  const text0 = textNode(span0!)!;
  const text1 = textNode(span1!)!;
  expect(text0.textContent).toBe("header");
  expect(text1.textContent).toBe("progress 1");

  // Tail replacement updates text node in place without replacing row or span nodes.
  output.value = "header\nprogress 2";
  await flush();
  expect(lineNodes(view.host)[0]).toBe(line0!);
  expect(lineNodes(view.host)[1]).toBe(line1!);
  expect(spanNodes(line1!)[0]).toBe(span1!);
  expect(textNode(span1!)).toBe(text1);
  expect(text1.textContent).toBe("progress 2");

  // Adding a styled span on the tail keeps the earlier span and text node intact.
  output.value = "header\nprogress 2\u001b[33m!\u001b[0m";
  await flush();
  const tailSpans = spanNodes(line1!);
  expect(tailSpans[0]).toBe(span1!);
  expect(textNode(tailSpans[0]!)).toBe(text1);
  expect(tailSpans[1]!.textContent).toBe("!");
  expect(tailSpans[1]!.getAttribute("data-ansi-color")).toBe("33");

  // Cross-line ANSI state inserted on line 0 updates downstream attributes in place.
  output.value = "\u001b[31;1mheader\nprogress 2";
  await flush();
  expect(lineNodes(view.host)[0]).toBe(line0!);
  expect(lineNodes(view.host)[1]).toBe(line1!);
  expect(spanNodes(line0!)[0]).toBe(span0!);
  expect(spanNodes(line1!)[0]).toBe(span1!);
  expect(textNode(span1!)).toBe(text1);
  expect(span1!.getAttribute("data-ansi-color")).toBe("31");
  expect(span1!.getAttribute("data-ansi-bold")).toBe("true");
  expect(span1!.textContent).toBe("progress 2");

  // Resetting SGR clears attributes on the following line in place.
  output.value = "\u001b[31;1mheader\u001b[0m\nprogress 2";
  await flush();
  expect(lineNodes(view.host)[1]).toBe(line1!);
  expect(spanNodes(line1!)[0]).toBe(span1!);
  expect(textNode(span1!)).toBe(text1);
  expect(span1!.hasAttribute("data-ansi-color")).toBe(false);
  expect(span1!.hasAttribute("data-ansi-bold")).toBe(false);

  // Duplicate line text renders distinct rows without colliding keys.
  output.value = "same\nsame\nsame";
  await flush();
  const duplicates = lineNodes(view.host);
  expect(duplicates).toHaveLength(3);
  expect(new Set(duplicates).size).toBe(3);
  expect(duplicates.map((node) => node.textContent)).toEqual(["same", "same", "same"]);
  expect(duplicates[0]).toBe(line0!);
  expect(duplicates[1]).toBe(line1!);

  // Ensure line 0's original text node reference was preserved on plain updates.
  output.value = "header\nprogress 1\n";
  await flush();
  expect(textNode(span0!)).toBe(text0);
  expect(text0.textContent).toBe("header");
  view.unmount();
});

test("terminal clears to empty state and renders fresh rows when output resumes", async () => {
  const output = signal("first\nsecond");
  const view = mount(<Terminal output={output} labels={{ empty: "Waiting" }} />);
  const body = view.host.querySelector("[data-slot='terminal-body']")!;
  expect(lineNodes(view.host)).toHaveLength(2);
  expect(body.textContent).not.toContain("Waiting");

  output.value = "";
  await flush();
  expect(lineNodes(view.host)).toHaveLength(0);
  expect(body.textContent).toContain("Waiting");

  output.value = "fresh 1\nfresh 2";
  await flush();
  const freshLines = lineNodes(view.host);
  expect(freshLines.map((node) => node.textContent)).toEqual(["fresh 1", "fresh 2"]);
  expect(body.textContent).not.toContain("Waiting");
  view.unmount();
});

test("terminal preserves head, middle and tail row identity across folding and streaming", async () => {
  const lines = (count: number) => Array.from({ length: count }, (_, i) => `line-${i}`).join("\n");
  const output = signal(lines(4));
  const view = mount(<Terminal output={output} maxLines={4} />);
  const fold = view.host.querySelector<HTMLDetailsElement>("[data-slot='terminal-fold']")!;
  const toggle = view.host.querySelector("[data-fold-closed]")!;
  const initial = lineNodes(view.host);
  expect(initial).toHaveLength(4);
  expect(fold.hidden).toBe(true);

  // Crossing maxLines folds the middle while keeping head rows intact.
  output.value = lines(6);
  await flush();
  expect(fold.hidden).toBe(false);
  expect(toggle.textContent).toBe("Show the 2 hidden middle lines");
  const folded6 = lineNodes(view.host);
  expect(folded6.map((node) => node.textContent)).toEqual([
    "line-0",
    "line-1",
    "line-2",
    "line-3",
    "line-4",
    "line-5",
  ]);
  expect(folded6[0]).toBe(initial[0]!);
  expect(folded6[1]).toBe(initial[1]!);
  const middleNodes6 = lineNodes(fold);
  expect(middleNodes6.map((node) => node.textContent)).toEqual(["line-2", "line-3"]);
  const tailNodes6 = folded6.slice(4);
  expect(tailNodes6.map((node) => node.textContent)).toEqual(["line-4", "line-5"]);

  // Streaming while open preserves head, existing middle, and surviving tail nodes.
  fold.open = true;
  output.value = lines(7);
  await flush();
  expect(fold.open).toBe(true);
  expect(toggle.textContent).toBe("Show the 3 hidden middle lines");
  const folded7 = lineNodes(view.host);
  expect(folded7[0]).toBe(initial[0]!);
  expect(folded7[1]).toBe(initial[1]!);
  const middleNodes7 = lineNodes(fold);
  expect(middleNodes7[0]).toBe(middleNodes6[0]!);
  expect(middleNodes7[1]).toBe(middleNodes6[1]!);
  expect(middleNodes7[2]!.textContent).toBe("line-4");
  const tailNodes7 = folded7.slice(5);
  expect(tailNodes7[0]).toBe(tailNodes6[1]!);
  expect(tailNodes7[1]!.textContent).toBe("line-6");

  // Shrinking back within maxLines hides the fold while keeping head rows intact.
  output.value = lines(3);
  await flush();
  expect(fold.hidden).toBe(true);
  const shrunk = lineNodes(view.host);
  expect(shrunk.map((node) => node.textContent)).toEqual(["line-0", "line-1", "line-2"]);
  expect(shrunk[0]).toBe(initial[0]!);
  expect(shrunk[1]).toBe(initial[1]!);
  view.unmount();
});

test("terminal copies the live full output payload including folded lines", async () => {
  const output = signal(
    Array.from({ length: 6 }, (_, i) => `\u001b[32mline-${i}\u001b[0m`).join("\n"),
  );
  const copied: string[] = [];
  const view = mount(
    <Terminal
      output={output}
      maxLines={4}
      onCopy={async (text) => {
        copied.push(text);
      }}
    />,
  );
  const button = view.host.querySelector<HTMLButtonElement>("[data-slot='terminal-actions']")!;
  button.click();
  await flush();
  expect(copied).toEqual([output.value]);

  output.value = `${output.value}\nline-6`;
  await flush();
  button.click();
  await flush();
  expect(copied[1]).toBe(output.value);
  view.unmount();
});

test("terminal supports custom rows with positional identity, duplicates, folding and clear", async () => {
  const badge = <span className="badge">custom</span>;
  const rows = signal<readonly Child[]>(["alpha", badge, "same", "same"]);
  const view = mount(<Terminal rows={rows} maxLines={4} />);
  const initial = lineNodes(view.host);
  expect(initial).toHaveLength(4);
  expect(new Set(initial).size).toBe(4);
  const badgeNode = firstElementChild(initial[1]!)!;
  expect(badgeNode.textContent).toBe("custom");

  // Append past maxLines keeps head rows and reuses identical custom VNode identity.
  rows.value = ["alpha", badge, "same", "same", "tail"];
  await flush();
  const folded = lineNodes(view.host);
  expect(folded).toHaveLength(5);
  expect(folded[0]).toBe(initial[0]!);
  expect(folded[1]).toBe(initial[1]!);
  expect(firstElementChild(folded[1]!)).toBe(badgeNode);
  expect(view.host.querySelector<HTMLDetailsElement>("[data-slot='terminal-fold']")!.hidden).toBe(
    false,
  );

  // In-place update preserves row node identity.
  rows.value = ["alpha-updated", badge, "same", "same", "tail"];
  await flush();
  expect(lineNodes(view.host)[0]).toBe(initial[0]!);
  expect(lineNodes(view.host)[0]!.textContent).toBe("alpha-updated");
  expect(firstElementChild(lineNodes(view.host)[1]!)).toBe(badgeNode);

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
  const listeners = new Set<(value: string) => void>();
  const output: SignalLike<string> = {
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
  const emit = (next: string) => {
    current = next;
    for (const listener of listeners) listener(next);
  };
  const view = mount(<Terminal output={output} />);
  expect(listeners.size).toBeGreaterThan(0);
  const [line0, line1] = lineNodes(view.host);
  const [span0] = spanNodes(line0!);
  const [span1] = spanNodes(line1!);
  const text0 = textNode(span0!)!;
  const text1 = textNode(span1!)!;

  emit("first\nsecond more");
  await flush();
  expect(lineNodes(view.host)[0]).toBe(line0!);
  expect(lineNodes(view.host)[1]).toBe(line1!);
  expect(spanNodes(line0!)[0]).toBe(span0!);
  expect(textNode(span0!)).toBe(text0);
  expect(spanNodes(line1!)[0]).toBe(span1!);
  expect(textNode(span1!)).toBe(text1);
  expect(text1.textContent).toBe("second more");

  emit("first\nsecond more\nthird");
  await flush();
  expect(lineNodes(view.host)[0]).toBe(line0!);
  expect(lineNodes(view.host)[1]).toBe(line1!);
  expect(lineNodes(view.host)[2]!.textContent).toBe("third");

  view.unmount();
  expect(listeners.size).toBe(0);
});
