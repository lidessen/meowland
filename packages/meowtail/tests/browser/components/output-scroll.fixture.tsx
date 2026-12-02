import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { themeAttributes } from "meowcss";
import { createMeowtail } from "../../../src/registry/factory";
import { standardOptions, standardTheme } from "../../../src/theme";
import { TerminalBlock } from "../../../src/components/terminal-block";
import { CodeBlock } from "../../../src/components/code-block";
import { ReadBlock } from "../../../src/components/read-block";
import { DiffBlock } from "../../../src/components/diff-block";
import { SearchResults } from "../../../src/components/search-results";

const output = signal(Array.from({ length: 30 }, (_, index) => `Line ${index + 1}`).join("\n"));
const emptyOutput = signal("");
let count = 30;
const host = document.getElementById("host")!;
for (const [name, value] of Object.entries(
  themeAttributes(standardTheme, standardOptions.select({ scheme: "light" })),
))
  host.setAttribute(name, value);
const sheet = document.createElement("style");
sheet.textContent = standardTheme.cssText;
document.head.append(sheet);
const renderer = createWebRenderer(createRuntime({ plugins: [createMeowtail()] }));
renderer.render(
  <div style="width:320px">
    <button
      id="append"
      onClick={() => {
        count += 1;
        output.value += `\nLine ${count}`;
      }}
    >
      Append output
    </button>
    <TerminalBlock
      id="stream-terminal"
      command={Array.from({ length: 20 }, (_, index) => `step ${index + 1}`).join("\n")}
      output={output}
      running
      maxLines={8}
      style="--ui-terminal-output-max-height:100px"
      onCopy={async (text) => {
        Object.assign(window, { copiedOutput: text });
      }}
    />
    <button
      id="start-output"
      onClick={() => {
        emptyOutput.value = "First result";
      }}
    >
      Start output
    </button>
    <TerminalBlock id="empty-terminal" command="run" output={emptyOutput} running />
    <CodeBlock code="A deliberately long code line that should overflow horizontally instead of changing the source." />
    <ReadBlock lines={[{ number: 1, text: "Read content" }]} />
    <DiffBlock
      files={[{ path: "sample.txt", lines: [{ kind: "added", text: "Added content" }] }]}
    />
    <SearchResults kind="paths" total={1} paths={["src/sample.txt"]} />
  </div>,
  host,
);
