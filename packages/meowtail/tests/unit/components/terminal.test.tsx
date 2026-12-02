import { expect, test } from "bun:test";
import { createRuntime, h, type Props } from "meowjsx";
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
