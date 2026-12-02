import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { Stack } from "../src/components/stack";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockHeading,
  CodeBlockTitle,
} from "../src/components/code-block";

export const ReadHighlightStory = defineStory({
  id: "read-highlight",
  title: "Code Block · File windows with multi-line syntax",
  group: "Content and inspection",
  groupOrder: 70,
  component: "CodeBlock",
  render: () => (
    <Stack>
      <CodeBlock
        language="typescript"
        highlight="visible"
        showLineNumbers
        startLine={41}
        totalLines={120}
        maxLines={6}
        highlightLines={[]}
        code={[
          "/* comment starts",
          "  still a comment",
          "  const notCode = 'comment';",
          "  comment continues",
          "  whitespace is preserved  ",
          "  comment closes */",
          "const result: number = 42;",
          "",
          "export { result };",
        ].join("\n")}
      >
        <CodeBlockHeading>
          <CodeBlockTitle>src/example.ts</CodeBlockTitle>
        </CodeBlockHeading>
        <CodeBlockActions />
      </CodeBlock>
      <CodeBlock
        language="not-a-supported-language"
        highlight="visible"
        showLineNumbers
        startLine={7}
        code="  <script> plain text  "
      >
        <CodeBlockHeading>
          <CodeBlockTitle>unknown.grammar</CodeBlockTitle>
        </CodeBlockHeading>
        <CodeBlockActions />
      </CodeBlock>
    </Stack>
  ),
});
