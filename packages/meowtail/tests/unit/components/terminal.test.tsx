import { expect, test } from "bun:test";
import type { Window } from "happy-dom";
import { createRuntime, h, type Child, type Props } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { Reasoning } from "../../../src/chat/reasoning";
import { Markdown } from "../../../src/components/markdown";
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
import { externalSignal } from "./external-signal";
import { mountComponent } from "./mount";

function mount(node: Child) {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  return mountComponent(node, runtime);
}

function mountCounted(node: Child) {
  const runtime = createRuntime({ plugins: [createMeowtail()] });
  const counts = { reads: 0, texts: 0, properties: 0 };
  const view = mountComponent(node, {
    ...runtime,
    createRenderer: (strategy, options) =>
      runtime.createRenderer(
        {
          ...strategy,
          getNextSibling(...args) {
            counts.reads += 1;
            return strategy.getNextSibling(...args);
          },
          setText(...args) {
            counts.texts += 1;
            strategy.setText?.(...args);
          },
          setProperty(...args) {
            counts.properties += 1;
            return strategy.setProperty(...args);
          },
        },
        options,
      ),
  });
  const reset = () => Object.assign(counts, { reads: 0, texts: 0, properties: 0 });
  return { view, counts, reset };
}

const lineNodes = (root: Element) => [...root.querySelectorAll("[data-slot='terminal-line']")];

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

test.each([8, 128])("streaming appends one row without mutating %i existing rows", async (size) => {
  const labels = Array.from({ length: size }, (_, index) => `Entry ${index}`);
  const output = signal(labels.join("\n"));
  const text = signal(labels.join("\n\n"));
  const view = mount(
    <div>
      <Terminal output={output} maxLines={Infinity} />
      <Reasoning activity="Thinking" text={text} active />
      <Markdown text={text} streaming />
    </div>,
  );
  const slots = {
    terminal: "terminal-line",
    reasoning: "reasoning-text",
    markdown: "markdown-block",
  };
  const rows = (slot: string) => [...view.host.querySelectorAll(`[data-slot="${slot}"]`)];
  text.value += " edited";
  await Promise.resolve();
  const before = Object.entries(slots).map(([name, slot]) => ({
    name,
    slot,
    previous: rows(slot),
  }));
  const records: MutationRecord[] = [];
  const observer = new MutationObserver((batch) => {
    records.push(...batch);
  });

  try {
    observer.observe(view.host, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true,
    });
    output.value += "\nAppended.";
    text.value += "\n\nAppended.";
    const window = view.host.ownerDocument.defaultView as unknown as Window;
    // Wait for the observer callback to deliver the records.
    await window.happyDOM.waitUntilComplete();

    const added = records.flatMap((record) => [...record.addedNodes]);
    const changed = records.flatMap((record) => [...record.addedNodes, ...record.removedNodes]);
    const results = before.map(({ name, slot, previous }) => {
      const current = rows(slot);
      return [
        name,
        {
          count: current.length,
          text: current[size]?.textContent,
          added: added.includes(current[size]!),
          preserved:
            previous.length === size && previous.every((row, index) => row === current[index]),
          untouched: previous.every(
            (row) =>
              !records.some(({ target }) => row.contains(target)) &&
              !changed.some((node) => node.contains(row)),
          ),
        },
      ] as const;
    });
    const expected = {
      count: size + 1,
      text: "Appended.",
      added: true,
      preserved: true,
      untouched: true,
    };
    expect(Object.fromEntries(results)).toEqual({
      terminal: expected,
      reasoning: expected,
      markdown: expected,
    });
  } finally {
    observer.disconnect();
    view.unmount();
  }
});

test.each([8, 128])("terminal edits the last line without traversing %i rows", async (size) => {
  const output = signal(Array.from({ length: size }, (_, index) => `Line ${index}`).join("\n"));
  const { view, counts, reset } = mountCounted(<Terminal output={output} />);
  const texts = () => lineNodes(view.host).map((row) => row.querySelector("span")!.lastChild!);
  await Promise.resolve();
  const history = texts().slice(0, -1);
  expect(history).toHaveLength(size - 1);
  reset();
  output.value += " edited";
  await Promise.resolve();
  const edited = texts();
  expect(edited.at(-1)?.nodeValue).toBe(`Line ${size - 1} edited`);
  expect(history.every((node, index) => node === edited[index])).toBe(true);
  expect(counts.reads).toBeLessThanOrEqual(1);
  expect(counts.texts).toBe(1);
  output.value += "\nNew line";
  await Promise.resolve();
  output.value += " edited";
  await Promise.resolve();
  output.value = output.value.replace("Line 0", "First line");
  await Promise.resolve();
  const [previous, last] = texts().slice(-2);
  expect(previous === edited.at(-1) && previous?.nodeValue === `Line ${size - 1} edited`).toBe(
    true,
  );
  expect(last?.nodeValue).toBe("New line edited");
  view.unmount();
});

test.each([8, 128])("reasoning and markdown edit the last of %i segments locally", async (size) => {
  const initial = Array.from({ length: size }, (_, index) => `Entry ${index}`).join("\n\n");
  const text = signal(initial);
  const cases = [
    ["reasoning-text", "textContent", <Reasoning activity="Thinking" text={text} active />],
    ["markdown-block", "innerHTML", <Markdown text={text} streaming />],
  ] as const;
  for (const [slot, key, node] of cases) {
    text.value = initial;
    const { view, counts, reset } = mountCounted(node);
    const rows = () => [...view.host.querySelectorAll(`[data-slot='${slot}']`)];
    await Promise.resolve();
    const history = rows().slice(0, -1);
    reset();
    text.value += " edited";
    await Promise.resolve();
    const edited = rows();
    const expected = ["First entry", `Entry ${size - 1} edited`, "New entry edited"];
    expect(edited[size - 1]?.[key]).toBe(expected[1]);
    expect(history.every((element, index) => element === edited[index])).toBe(true);
    const writes = slot === "reasoning-text" ? counts.texts : counts.texts + counts.properties;
    expect([counts.reads, writes]).toEqual([0, 1]);
    text.value += "\n\nNew entry";
    await Promise.resolve();
    text.value += " edited";
    await Promise.resolve();
    text.value = text.value.replace("Entry 0", "First entry");
    await Promise.resolve();
    text.value = text.value.replace("\n\nNew entry", "\n\n\nNew entry");
    await Promise.resolve();
    const cur = rows();
    expect([cur[0], cur[size - 1], cur[size]].map((row) => row?.[key])).toEqual(expected);
    expect(cur[size - 1] === edited[size - 1]).toBe(true);
    view.unmount();
  }
});

test("terminal updates ANSI styling on a streamed replacement", async () => {
  const output = signal("\u001b[31;1mheader\nprogress");
  const view = mount(<Terminal output={output} />);
  const span = lineNodes(view.host)[1]!.querySelector("span")!;
  const text = [...span.childNodes].find((node) => node.nodeType === Node.TEXT_NODE)!;
  expect(span.getAttribute("data-ansi-color")).toBe("31");
  expect(span.getAttribute("data-ansi-bold")).toBe("true");

  output.value = "\u001b[31;1mheader\u001b[0m\nprogress 2";
  await Promise.resolve();
  expect(text.parentNode === span && text.nodeValue === "progress 2").toBe(true);
  expect(span.hasAttribute("data-ansi-color")).toBe(false);
  expect(span.hasAttribute("data-ansi-bold")).toBe(false);
  output.value = "\u001b[32mupdated header\nprogress 2";
  await Promise.resolve();
  expect(lineNodes(view.host)[0]?.textContent).toBe("updated header");
  expect(span.getAttribute("data-ansi-color")).toBe("32");
  view.unmount();
});

test("terminal keeps the middle open as output grows and copies the full output", async () => {
  const lines = (count: number) =>
    Array.from({ length: count }, (_, index) => `\u001b[32mline-${index}\u001b[0m`).join("\n");
  const output = signal(lines(4));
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
  const fold = view.host.querySelector<HTMLDetailsElement>("[data-slot='terminal-fold']")!;
  const head = lineNodes(view.host).slice(0, 2);
  expect(fold.hidden).toBe(true);

  output.value = lines(6);
  await Promise.resolve();
  expect(fold.hidden).toBe(false);
  const [middle, tail] = [lineNodes(fold)[0]!, lineNodes(view.host)[5]!];
  fold.open = true;
  output.value = lines(7);
  await Promise.resolve();
  const grown = lineNodes(view.host);
  expect(head.length === 2 && head.every((row, index) => row === grown[index])).toBe(true);
  expect(Boolean(middle && tail && middle === lineNodes(fold)[0] && tail === grown[5])).toBe(true);
  expect(fold.open).toBe(true);
  expect(fold.querySelector("[data-fold-closed]")!.textContent).toBe(
    "Show the 3 hidden middle lines",
  );

  view.host.querySelector<HTMLButtonElement>("[data-slot='terminal-actions']")!.click();
  await Promise.resolve();
  expect(copied).toEqual([output.value]);

  output.value = lines(3);
  await Promise.resolve();
  const unfolded = lineNodes(view.host);
  expect(head.every((row, index) => row === unfolded[index])).toBe(true);
  expect(fold.hidden).toBe(true);
  view.unmount();
});

test("terminal handles duplicate output lines and resumes after clearing", async () => {
  const output = signal("same\nsame");
  const view = mount(<Terminal output={output} labels={{ empty: "Waiting" }} />);
  expect(lineNodes(view.host).map((row) => row.textContent)).toEqual(["same", "same"]);
  output.value = "changed\nsame\n";
  await Promise.resolve();
  expect(lineNodes(view.host).map((row) => row.textContent)).toEqual(["changed", "same"]);
  output.value = output.value.slice(0, -1);
  await Promise.resolve();
  expect(lineNodes(view.host).map((row) => row.textContent)).toEqual(["changed", "same"]);

  output.value = "";
  await Promise.resolve();
  expect(lineNodes(view.host)).toHaveLength(0);
  expect(view.host.textContent).toContain("Waiting");

  output.value = "Fresh";
  await Promise.resolve();
  expect(lineNodes(view.host).map((row) => row.textContent)).toEqual(["Fresh"]);
  view.unmount();
});

test("terminal renders duplicate custom rows, updates and clears them", async () => {
  const badge = <span className="badge">custom</span>;
  const rows = signal<readonly Child[]>(["alpha", badge, "same", "same"]);
  const view = mount(<Terminal rows={rows} />);
  expect(lineNodes(view.host).map((row) => row.textContent)).toEqual([
    "alpha",
    "custom",
    "same",
    "same",
  ]);

  const badgeNode = view.host.querySelector(".badge")!;
  rows.value = ["updated", badge];
  await Promise.resolve();
  expect(lineNodes(view.host).map((row) => row.textContent)).toEqual(["updated", "custom"]);
  expect(Boolean(badgeNode && view.host.querySelector(".badge") === badgeNode)).toBe(true);

  rows.value = [];
  await Promise.resolve();
  expect(lineNodes(view.host)).toHaveLength(0);
  expect(view.host.textContent).toContain("No content");
  view.unmount();
});

test("terminal tracks external output and unsubscribes on unmount", async () => {
  const output = externalSignal("first\nsecond");
  const view = mount(<Terminal output={output} />);
  expect(output.listeners.size).toBe(1);

  output.set("first\nsecond more\nthird");
  await Promise.resolve();
  expect(lineNodes(view.host).map((row) => row.textContent)).toEqual([
    "first",
    "second more",
    "third",
  ]);

  view.unmount();
  expect([output.subscriptions, output.listeners.size]).toEqual([1, 0]);
});
