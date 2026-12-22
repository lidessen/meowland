import { canvas } from "meowbook/canvas";
import { Fragment, h, type Child } from "meowjsx";
import {
  Card,
  CodeBlock,
  CodeBlockActions,
  CodeBlockCaption,
  CodeBlockHeading,
  CodeBlockLanguage,
  CodeBlockTitle,
  Link,
  Stack,
  Table,
  Tabs,
  TabsIndicator,
  TabsList,
  TabsPanel,
  TabsTab,
  Button,
} from "meowtail";
import { Icon } from "meowtail/icons";
import {
  kebabCase,
  styleAxes,
  type CatalogComponent,
  type CatalogMeta,
  type CatalogStyleProps,
} from "./catalog";
import { displayName } from "./families";
import { componentSlots } from "./component-theme";
import { splitTopLevel } from "./code";
import { splitSummary, type ComponentProps, type KeyboardBinding } from "./props";

/** The language label of the code surface, from the source file extension. */
function languageFor(file?: string): string | undefined {
  if (!file) return undefined;
  const separator = file.lastIndexOf(".");
  return separator < 0 ? undefined : file.slice(separator + 1) || undefined;
}

/** The live example of one story. */
export function Preview({
  storyId,
  title,
  defer = false,
  tall = false,
  theme = "standard",
  wide = false,
}: {
  storyId: string;
  title: string;
  defer?: boolean;
  tall?: boolean;
  theme?: string;
  wide?: boolean;
}): Child {
  const source = canvas.url("/playground/canvas.html", {
    story: storyId,
    embedded: true,
    theme,
    liveTheme: true,
    fit: true,
  });
  return (
    <Card variant="surface" className={wide ? "docs-preview docs-preview-wide" : "docs-preview"}>
      <iframe
        className={tall ? "docs-preview-frame docs-preview-frame-tall" : "docs-preview-frame"}
        src={defer ? undefined : source}
        data-meowbook-src={defer ? source : undefined}
        title={title}
      />
    </Card>
  );
}

/**
 * The code behind an example. The library code surface carries the source name
 * and its location; the site only supplies the source and the file.
 */
export function CodeSample({
  source,
  file,
  line,
}: {
  source: string;
  file?: string;
  line?: number;
}): Child {
  return (
    <CodeBlock code={source} language={languageFor(file)}>
      <CodeBlockHeading>
        <CodeBlockTitle>{file}</CodeBlockTitle>
        <CodeBlockCaption>{line === undefined ? undefined : `line ${line}`}</CodeBlockCaption>
        <CodeBlockLanguage />
      </CodeBlockHeading>
      <CodeBlockActions />
    </CodeBlock>
  );
}

/** One example: the live preview and the code behind it. */
export function StoryExample({
  storyId,
  title,
  description,
  source,
  file,
  line,
  defer = false,
  tall = false,
  theme = "standard",
  wide = false,
}: {
  storyId: string;
  title: string;
  description?: string;
  source?: string;
  file?: string;
  line?: number;
  defer?: boolean;
  tall?: boolean;
  theme?: string;
  wide?: boolean;
}): Child {
  const preview = (
    <Preview storyId={storyId} title={title} defer={defer} tall={tall} theme={theme} wide={wide} />
  );
  return (
    <Stack gap="group" className="docs-example">
      <div className="docs-example-bar">
        <div className="docs-example-head">
          <h3 className="docs-example-title">{title}</h3>
          {description ? <p className="docs-note">{description}</p> : null}
        </div>
        <Link
          className="docs-quiet-link docs-example-open"
          href={`/playground/?story=${encodeURIComponent(storyId)}`}
        >
          Open in playground
          <Icon name="arrow-right" size={14} />
        </Link>
      </div>
      {source ? (
        <Tabs data-docs-tabs="">
          <TabsList aria-label={`${title}: preview or code`}>
            <TabsIndicator />
            <TabsTab value="preview">Preview</TabsTab>
            <TabsTab value="code">Code</TabsTab>
          </TabsList>
          <TabsPanel value="preview">{preview}</TabsPanel>
          <TabsPanel value="code">
            <CodeSample source={source} file={file} line={line} />
          </TabsPanel>
        </Tabs>
      ) : (
        preview
      )}
    </Stack>
  );
}

/** The install command for a package. */
export function InstallLine({ command }: { command: string }): Child {
  return (
    <Card variant="surface" className="docs-install">
      <Icon name="terminal" size={14} />
      <code data-docs-install-command="">{command}</code>
      {/* Wired by the page script; without it the command is still selectable text. */}
      <Button
        variant="quiet"
        className="docs-install-copy"
        size="icon-small"
        aria-label="Copy install command"
        hidden
      >
        <Icon name="copy" size={14} />
        <Icon name="check" size={14} />
      </Button>
    </Card>
  );
}

/** Prose with `code` spans, as JSDoc writes it. */
function inlineCode(text: string): Child[] {
  return text.split("`").map((piece, index) => (index % 2 === 1 ? <code>{piece}</code> : piece));
}

/** A note whose `code` spans, written as JSDoc does, render as code. */
export function InlineCodeNote({ text }: { text: string }): Child {
  return <p className="docs-note">{inlineCode(text)}</p>;
}

export const undocumentedKeyboard = "Keyboard actions have not been documented for this component.";

export function KeyboardTable({ rows = [] }: { rows?: readonly KeyboardBinding[] }): Child {
  if (!rows.length) return <Note>{undocumentedKeyboard}</Note>;
  return (
    <Table
      aria-label="Keyboard actions"
      columns={[
        { id: "keys", header: "Keys", width: 192, resizable: false },
        { id: "action", header: "Action", minWidth: 160, resizable: false },
      ]}
      rows={rows.map(({ keys, action }, index) => ({
        id: String(index),
        cells: [
          keys.map((key, keyIndex) => (
            <Fragment>
              {keyIndex ? ", " : null}
              <kbd>{key}</kbd>
            </Fragment>
          )),
          inlineCode(action),
        ],
      }))}
    />
  );
}

/** The shapes of a parenthesized union such as `( | { kind: "a" } | { kind: "b" } )`. */
function unionShapes(entry: string): string[] {
  return splitTopLevel(entry.replace(/^\(\s*|\s*\)$/g, ""), "|");
}

/** What the inherited part of a props interface adds, in words. */
function inheritedNote(extended: readonly string[]): Child | undefined {
  const unions = extended.filter((entry) => entry.startsWith("("));
  const others = extended.filter(
    (entry) => entry !== "Props" && !entry.startsWith("ThemedProps<") && !entry.startsWith("("),
  );
  const shapes = unions.length ? (
    <Stack gap="group">
      <p className="docs-note">It also takes exactly one of these shapes:</p>
      {unions.flatMap(unionShapes).map((shape) => (
        <code className="docs-prop-type docs-prop-shape">{shape}</code>
      ))}
    </Stack>
  ) : null;
  const note = inheritedSentence(extended.includes("Props"), others);
  if (!note && !shapes) return undefined;
  return (
    <Stack gap="group">
      {note}
      {shapes}
    </Stack>
  );
}

function inheritedSentence(element: boolean, others: readonly string[]): Child | undefined {
  if (!element && !others.length) return undefined;
  return (
    <Note>
      {element ? (
        <Fragment>
          Also takes <code>className</code>, <code>children</code> and the attributes and events of
          its root element.
        </Fragment>
      ) : null}
      {element && others.length ? " " : null}
      {others.length ? (
        <Fragment>
          {element ? "It also extends " : "Also takes the props of "}
          {others.map((entry, index) => (
            <Fragment>
              {index > 0 ? ", " : null}
              <code>{entry}</code>
            </Fragment>
          ))}
          .
        </Fragment>
      ) : null}
    </Note>
  );
}

/**
 * The props of a component in one table: its style axes first, then the props its interface
 * declares, each with its type, its default and the JSDoc written on it.
 */
export function PropsTable({
  style,
  props,
}: {
  style?: CatalogStyleProps;
  props?: ComponentProps;
}): Child {
  const rows: {
    name: string;
    type: string;
    default?: string;
    required?: boolean;
    note?: string;
  }[] = styleAxes(style).map((entry) => ({
    name: entry.axis,
    type: entry.choices.map((choice) => JSON.stringify(choice)).join(" | "),
    default: JSON.stringify(entry.default),
  }));
  for (const prop of props?.props ?? []) {
    if (prop.name === "className" || rows.some((row) => row.name === prop.name)) continue;
    rows.push({
      name: prop.name,
      type: prop.type,
      default: prop.default,
      required: !prop.optional,
      note: prop.description,
    });
  }
  const inherited = props ? inheritedNote(props.extends) : undefined;
  if (!rows.length) {
    return inherited ?? <Note>This component documents no props of its own.</Note>;
  }
  return (
    <Stack gap="group">
      <Table
        aria-label="Props"
        columns={[
          { id: "prop", header: "Prop", width: 288, resizable: false },
          { id: "type", header: "Type", width: 272, resizable: false },
          { id: "default", header: "Default", minWidth: 128, resizable: false },
        ]}
        rows={rows.map((row) => ({
          id: row.name,
          cells: [
            <div className="docs-prop">
              <span className="docs-prop-name">
                <code>{row.name}</code>
                {row.required ? <span className="docs-prop-required">Required</span> : null}
              </span>
              {row.note ? <span className="docs-prop-note">{inlineCode(row.note)}</span> : null}
            </div>,
            <code className="docs-prop-type">{row.type}</code>,
            row.default === undefined ? (
              <span className="docs-prop-none">–</span>
            ) : (
              <code className="docs-prop-type">{row.default}</code>
            ),
          ],
        }))}
      />
      {inherited ?? null}
    </Stack>
  );
}

/** Signatures and change reasons from the component's TypeScript declarations. */
export function InteractionApi({ props }: { props?: ComponentProps }): Child {
  const memberTables = [
    {
      heading: "Controller",
      name: props?.controller?.name,
      fields: props?.controller?.members,
      headers: ["Method", "Signature"],
    },
    { heading: "Render state", fields: props?.renderState, headers: ["State", "Type"] },
  ];
  return [
    ...memberTables.map(({ heading, name, fields, headers }) =>
      fields?.length ? (
        <div>
          <h3 className="docs-example-title">{heading}</h3>
          {name ? (
            <p>
              <code>{name}</code>
            </p>
          ) : null}
          <Table
            aria-label={heading}
            columns={[
              { id: "name", header: headers[0]!, width: 224, resizable: false },
              { id: "type", header: headers[1]!, minWidth: 272, resizable: false },
            ]}
            rows={fields.map((member) => ({
              id: member.name,
              cells: [
                <code>{member.name}</code>,
                <div className="docs-prop">
                  <code className="docs-prop-type">{member.type}</code>
                  {member.description ? (
                    <span className="docs-prop-note">{inlineCode(member.description)}</span>
                  ) : null}
                </div>,
              ],
            }))}
          />
        </div>
      ) : null,
    ),
    props?.reasons?.length ? (
      <div>
        <h3 className="docs-example-title">Change reasons</h3>
        <Table
          aria-label="Change reasons"
          columns={[
            { id: "callback", header: "Callback", width: 224, resizable: false },
            { id: "reasons", header: "Reasons", minWidth: 272, resizable: false },
          ]}
          rows={props.reasons.map(({ callback, values }) => ({
            id: callback,
            cells: [
              <code>{callback}</code>,
              <code className="docs-prop-type">{values.join(" | ")}</code>,
            ],
          }))}
        />
      </div>
    ) : null,
    props?.dataAttributeDetails?.length ? (
      <div>
        <h3 className="docs-example-title">Data attributes</h3>
        <Table
          aria-label="Data attributes"
          columns={[
            { id: "attribute", header: "Attribute", width: 224, resizable: false },
            { id: "part", header: "Part", width: 160, resizable: false },
            { id: "meaning", header: "Meaning", minWidth: 240, resizable: false },
          ]}
          rows={props.dataAttributeDetails.map(({ name, part, meaning }) => ({
            id: name,
            cells: [<code>{name}</code>, <code>{part}</code>, meaning],
          }))}
        />
      </div>
    ) : null,
  ];
}

/** The DOM parts a component paints. */
export function PartList({ meta }: { meta?: CatalogMeta }): Child {
  if (!meta) return <p className="docs-note">This component has no registry metadata.</p>;
  return (
    <Table
      aria-label="DOM parts"
      columns={[
        { id: "part", header: "Part", width: 224, resizable: false },
        { id: "slot", header: "data-slot", minWidth: 272, resizable: false },
      ]}
      rows={componentSlots(meta).map(({ part, slot }) => ({
        id: part,
        cells: [<code>{part}</code>, <code>{slot}</code>],
      }))}
    />
  );
}

/** A short remark under a section. */
export function Note({ children }: { children: Child }): Child {
  return <p className="docs-note">{children}</p>;
}

/**
 * The family parts a page documents beside the owner's DOM parts: each part's summary and props
 * from its own source, so a part needs no page of its own.
 */
export function FamilyParts({
  component,
  props,
}: {
  component: CatalogComponent;
  props?: ReadonlyMap<string, ComponentProps>;
}): Child {
  if (!component.parts.length) return null;
  return (
    <div>
      <h3 className="docs-example-title">Family parts</h3>
      <p className="docs-note">
        Compose these inside {displayName(component.title)}; each is a separate export.
      </p>
      <Stack gap="group">
        {component.parts.map((name) => {
          const doc = props?.get(name);
          const hasProps = Boolean(doc?.props.length);
          return (
            <details className="docs-family-part" id={kebabCase(name)}>
              <summary>
                <code>{name}</code>
                {doc?.summary ? ` ${splitSummary(doc.summary).summary.replace(/`/g, "")}` : ""}
              </summary>
              {hasProps ? (
                <PropsTable props={doc} />
              ) : (
                <Note>This part takes only native props.</Note>
              )}
            </details>
          );
        })}
      </Stack>
    </div>
  );
}

/** The agent actions a component declares and how a host reaches them. */
export function AgentNotes({ meta }: { meta?: CatalogMeta }): Child {
  const actions = meta?.agent ?? [];
  if (!actions.length)
    return (
      <Note>
        This component declares no agent actions of its own. A bridge reads its parts from their
        descriptors, and a native element inside it takes the DOM actions its element supports.
      </Note>
    );
  return (
    <Stack gap="group">
      <Table
        aria-label="Agent actions"
        columns={[
          { id: "action", header: "Action", width: 224, resizable: false },
          { id: "reach", header: "Reached with", minWidth: 272, resizable: false },
        ]}
        rows={actions.map((action) => ({
          id: action,
          cells: [
            <code>{action}</code>,
            <code>{`bridge.act({ targetRef, type: "${action}" })`}</code>,
          ],
        }))}
      />
      <Note>
        On the host, <code>createAgentBridge({"{ root, authorize }"})</code> from{" "}
        <code>meowtail/agent</code> lists each mounted target with its <code>actions</code> in{" "}
        <code>bridge.snapshot()</code>. A call checks that the target is still mounted and the
        action is still available, and an action that changes a value goes through the same
        cancelable change as the user's own.
      </Note>
    </Stack>
  );
}
