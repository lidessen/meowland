import { h } from "meowjsx";
import { Button, Stack } from "meowtail";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockCaption,
  CodeBlockHeading,
  CodeBlockLanguage,
  CodeBlockTitle,
} from "meowtail/content";
import { defineStory } from "meowbook";

export const CodeBlockStory = defineStory({
  id: "code-block",
  title: "Code Block · Language, copy, and wrapping",
  group: "Content and inspection",
  groupOrder: 70,
  component: "CodeBlock",
  render: () => (
    <Stack>
      <CodeBlock
        language="typescript"
        code={
          'const description = "Preserves code whitespace and long lines; soft wrap only changes the display, not the copied content.";\nconsole.log(description);'
        }
      />
      <CodeBlock
        code={'<script>alert("Displayed only, not executed")</script>\n  Preserves indentation'}
        defaultWrap
      />
      <CodeBlock
        language="Copy failed example"
        code="clipboard permission denied"
        onCopy={async () => {
          throw new Error("denied");
        }}
      />
    </Stack>
  ),
});

export const CodeBlockHeaderStory = defineStory({
  id: "code-block-header",
  title: "Code Block · Title, caption, and host actions",
  group: "Content and inspection",
  groupOrder: 70,
  component: "CodeBlock",
  description:
    "A named code surface keeps its language, soft-wrap, and copy controls; the title and quiet caption share the header, and host actions sit before the built-in ones.",
  covers: ["title", "caption", "host actions", "soft wrap", "copy feedback"],
  render: () => (
    <Stack>
      <CodeBlock
        language="typescript"
        code={`import { signal } from "meowjsx/signal";

const connection = signal<"idle" | "connecting" | "ready">("idle");

export async function connect(endpoint: string) {
  connection.value = "connecting";
  await fetch(endpoint, { method: "HEAD" });
  connection.value = "ready";
}`}
      >
        <CodeBlockHeading>
          <CodeBlockTitle>connection.ts</CodeBlockTitle>
          <CodeBlockCaption>examples/authoring</CodeBlockCaption>
          <CodeBlockLanguage />
        </CodeBlockHeading>
        <CodeBlockActions>
          {[
            <Button variant="quiet" size="small">
              Open in workbench
            </Button>,
            <Button variant="quiet" size="small">
              View source
            </Button>,
          ]}
        </CodeBlockActions>
      </CodeBlock>
      <CodeBlock language="shell" code="bun add meowtail">
        <CodeBlockHeading>
          <CodeBlockTitle>Install the package</CodeBlockTitle>
          <CodeBlockCaption>Run once in the workspace root.</CodeBlockCaption>
          <CodeBlockLanguage />
        </CodeBlockHeading>
        <CodeBlockActions>
          <Button variant="quiet" size="small">
            Package reference
          </Button>
        </CodeBlockActions>
      </CodeBlock>
    </Stack>
  ),
});

export const CodeBlockAnnotatedStory = defineStory({
  id: "code-block-annotated",
  title: "Code Block · Line annotations",
  group: "Content and inspection",
  groupOrder: 70,
  component: "CodeBlock",
  covers: ["line numbers", "highlighted lines", "diff lines", "compact size"],
  render: () => (
    <CodeBlock
      density="compact"
      language="typescript"
      code={
        'const previous = false;\n  const current = true;\n\nconst description = "A deliberately long line for trying soft wrap without changing the copied source.";'
      }
      showLineNumbers
      highlightLines={[4]}
      diffLines={{ added: [2], removed: [1] }}
    >
      <CodeBlockHeading>
        <CodeBlockTitle>review.ts</CodeBlockTitle>
        <CodeBlockLanguage />
      </CodeBlockHeading>
      <CodeBlockActions />
    </CodeBlock>
  ),
});
