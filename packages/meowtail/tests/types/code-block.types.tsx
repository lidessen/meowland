import { h, type Child } from "meowjsx";
import { signal } from "meowjsx/signal";
import { Button } from "../../src/components/button";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockCaption,
  CodeBlockHeading,
  CodeBlockLanguage,
  CodeBlockTitle,
} from "../../src/components/code-block";

const title = signal<Child>("connection.ts");
const caption = signal<Child>("examples/authoring · TypeScript");
const hostActions = signal<Child>(<Button size="small">Open in workbench</Button>);

const liveHeader = (
  <CodeBlock code={signal('const endpoint = "/api/health";')} language={signal("typescript")}>
    <CodeBlockHeading>
      <CodeBlockTitle>{title}</CodeBlockTitle>
      <CodeBlockCaption>{caption}</CodeBlockCaption>
      <CodeBlockLanguage />
    </CodeBlockHeading>
    <CodeBlockActions>{hostActions}</CodeBlockActions>
  </CodeBlock>
);

const plainHeader = (
  <CodeBlock code="bun add meowtail" language="shell">
    <CodeBlockHeading>
      <CodeBlockTitle>Install the package</CodeBlockTitle>
      <CodeBlockCaption>
        <span>Run once in the workspace root.</span>
      </CodeBlockCaption>
      <CodeBlockLanguage />
    </CodeBlockHeading>
    <CodeBlockActions>
      <span>
        <Button size="small" variant="quiet">
          Package reference
        </Button>
      </span>
    </CodeBlockActions>
  </CodeBlock>
);

// The default header: the language and the built-in controls.
const languageOnlyHeader = (
  <CodeBlock code="const ready = true;" defaultWrap onCopy={async () => {}} />
);

const structuredTitle = (
  <CodeBlock code="ready">
    <CodeBlockHeading>
      {/* @ts-expect-error A title is rendered content or a Signal, not a configuration object. */}
      <CodeBlockTitle>{{ file: "connection.ts" }}</CodeBlockTitle>
      <CodeBlockLanguage />
    </CodeBlockHeading>
    <CodeBlockActions />
  </CodeBlock>
);

void liveHeader;
void plainHeader;
void languageOnlyHeader;
void structuredTitle;
