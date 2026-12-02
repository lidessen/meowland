import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { Stack } from "../src/components/stack";
import { Terminal } from "../src/components/terminal";
import { ReadBlock } from "../src/components/read-block";
import { DiffBlock } from "../src/components/diff-block";
import { SearchResults } from "../src/components/search-results";

export const TerminalsStory = defineStory({
  id: "output-blocks",
  title: "Terminal · Terminal, file, diff and search",
  group: "Content and inspection",
  groupOrder: 70,
  component: "Terminal",
  description:
    "One titled, capped and copyable surface carries every kind of tool output: a long result hides its middle on screen while Copy keeps the whole payload.",
  covers: ["terminal", "Terminal", "ReadBlock", "DiffBlock", "SearchResults"],
  render: () => (
    <Stack>
      <Terminal
        command="bun test"
        cwd="meowland"
        exitCode={0}
        output={
          "\u001b[32mPASS\u001b[0m renderer\n" +
          Array.from({ length: 24 }, (_, i) => `case ${i + 1}: passed`).join("\n")
        }
      />
      <ReadBlock
        totalLines={120}
        lines={Array.from({ length: 24 }, (_, i) => ({
          number: i + 41,
          text: `const item${i} = ${i};`,
          highlighted: i === 2,
        }))}
      >
        src/main.ts
      </ReadBlock>
      <DiffBlock
        files={[
          {
            path: "theme.ts",
            lines: [
              { kind: "context", text: "export const theme = {" },
              { kind: "removed", text: "  radius: 8," },
              { kind: "added", text: "  radius: 16," },
              { kind: "context", text: "};" },
            ],
          },
        ]}
      />
      <SearchResults
        kind="matches"
        total={20}
        truncated
        files={[
          { path: "src/theme.ts", matches: [{ lineNumber: 12, line: "export const theme = {};" }] },
          {
            path: "src/main.ts",
            matches: [{ lineNumber: 4, line: "import { theme } from './theme';" }],
          },
        ]}
      />
    </Stack>
  ),
});

export const TerminalStatesStory = defineStory({
  id: "terminal-states",
  title: "Terminal · Running, failure, and unknown status",
  group: "Content and inspection",
  groupOrder: 70,
  component: "Terminal",
  render: () => (
    <Stack>
      <Terminal command={"bun test\n  --filter renderer\n"} cwd="/workspace/meowland" running />
      <Terminal command="bun test" cwd="/workspace/meowland" exitCode={1} output="FAIL renderer" />
      <Terminal command="sleep 30" signal="SIGTERM" output="" />
      <Terminal command="echo result" output={"result\n"} />
      <Terminal command="echo 'completed'" exitCode={0} output={"completed\n"} />
    </Stack>
  ),
});
