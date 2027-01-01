import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { h, type Child, type Props, type Context } from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal } from "meowjsx/signal";
import { copyTextToClipboard } from "../clipboard";
import { ChevronRightIcon, CopyIcon } from "../internal/chrome-icons";
import { CodeBlock } from "./code-block";
import { partAttributes } from "../internal/part-attributes";
import { jsonTreeOptions } from "./json-tree.options";
export { jsonTreeOptions } from "./json-tree.options";

export type JsonValue =
  | null
  | boolean
  | number
  | string
  | readonly JsonValue[]
  | { readonly [key: string]: JsonValue };

export interface JsonTreeLabels {
  /** The copy button's accessible name from the property name. Defaults to "Copy <name>". */
  copy?: (name: string) => string;
  /** The feedback after a copy. Defaults to "Copied". */
  copied?: string;
  /** The feedback when copying fails. Defaults to "Copy failed". */
  copyFailed?: string;
  /** The disclosure's title when the `disclosure` variant has no children. Defaults to "JSON". */
  title?: string;
  /** The note above text that is not valid JSON. Defaults to "Invalid JSON; showing the original text.". */
  invalid?: string;
  /** The note above a payload that cannot be serialized. Defaults to a text-representation note. */
  unserializable?: string;
}

/**
 * The value to show: a JSON `data` value, JSON `text` parsed on first use (invalid text stays
 * verbatim under a note), or any host `payload`, serialized on first use.
 */
export type JsonTreeProps = Props &
  ThemedProps<typeof jsonTreeOptions> & {
    /** The property name shown before the value; defaults to "JSON" at the root. */
    name?: string;
    label?: never;
    defaultOpen?: boolean;
    onCopy?: (text: string) => Promise<void>;
    /** Live copy button name and feedback; nested branches inherit it. */
    labels?: MaybeSignal<JsonTreeLabels>;
  } & (
    | { data: JsonValue; text?: never; payload?: never }
    | { text: string; data?: never; payload?: never }
    | { payload: unknown; data?: never; text?: never }
  );

function parseSource(
  source: { data?: JsonValue; text?: string; payload?: unknown },
  labels: MaybeSignal<JsonTreeLabels> | undefined,
): { value: JsonValue } | { note: string; raw: string } {
  if (source.data !== undefined) return { value: source.data };
  if (source.text !== undefined) {
    try {
      return { value: JSON.parse(source.text) as JsonValue };
    } catch {
      return {
        note: unwrap(labels)?.invalid ?? "Invalid JSON; showing the original text.",
        raw: source.text,
      };
    }
  }
  try {
    const serialized = JSON.stringify(source.payload);
    if (serialized === undefined) throw new Error("not serializable");
    return { value: JSON.parse(serialized) as JsonValue };
  } catch {
    return {
      note:
        unwrap(labels)?.unserializable ??
        "Cannot serialize to JSON; showing the value's text representation.",
      raw: String(source.payload),
    };
  }
}

/**
 * A JSON value as an expandable tree. Children are materialized only when their branch is first
 * expanded.
 * @keyboard Enter, Space | Toggle a branch from its focused expand button.
 */
export function JsonTree(
  {
    data,
    text,
    payload,
    name = "JSON",
    defaultOpen,
    variant,
    onCopy,
    labels,
    children: title,
    ...props
  }: JsonTreeProps,
  context: Context<typeof JsonTree>,
) {
  if (data === undefined || unwrap(variant) === "disclosure") {
    return JsonTreeFrame(
      { data, text, payload, defaultOpen, onCopy, labels, children: title, name, ...props },
      context,
    );
  }
  const open = defaultOpen ?? true;
  const container = data !== null && typeof data === "object";
  const feedback = signal("");
  const children = signal<Child>(null);
  let loaded = false;
  let alive = true;
  context.onCleanup(() => {
    alive = false;
  });
  const load = () => {
    if (loaded || !container) return;
    loaded = true;
    children.value = Object.entries(data).map(([key, value]) => (
      <JsonTree data={value} name={key} defaultOpen={false} onCopy={onCopy} labels={labels} />
    ));
  };
  if (open) load();
  const copy = async () => {
    try {
      await (onCopy ?? copyTextToClipboard)(JSON.stringify(data, null, 2));
      if (alive) feedback.value = unwrap(labels)?.copied ?? "Copied";
    } catch {
      if (alive) feedback.value = unwrap(labels)?.copyFailed ?? "Copy failed";
    }
  };
  const copyButton = (
    <button
      type={"button"}
      onClick={(event: Event) => {
        event.stopPropagation();
        void copy();
      }}
      aria-label={derived(() => unwrap(labels)?.copy?.(name) ?? `Copy ${name}`)}
      ref={[context.parts.copy]}
    >
      <CopyIcon size={12} />
    </button>
  );
  const summary = container
    ? `${Array.isArray(data) ? "Array" : "Object"}(${Object.keys(data).length})`
    : JSON.stringify(data);
  const row = [
    <span ref={[context.parts.property]}>{name}</span>,
    <span ref={[context.parts.punctuation]}>{": "}</span>,
    <span
      data-json-type={container ? "object" : data === null ? "null" : typeof data}
      ref={[context.parts.value]}
    >
      {summary}
    </span>,
  ];
  const attributes = partAttributes([context.parts.root, props.ref], props);
  return (
    <div {...props} {...attributes} ref={[context.parts.root, props.ref]}>
      {[
        container ? (
          <details
            open={open}
            onToggle={(event: Event) => {
              if ((event.currentTarget as HTMLDetailsElement).open) load();
            }}
          >
            <summary ref={[context.parts.summary]}>
              {[
                <span aria-hidden={"true"} ref={[context.parts.expander]}>
                  {<ChevronRightIcon size={12} />}
                </span>,
                ...row,
              ]}
            </summary>
            {<div ref={[context.parts.children]}>{children}</div>}
          </details>
        ) : (
          <div ref={[context.parts.summary]}>{row}</div>
        ),
        copyButton,
        <span role={"status"} aria-live={"polite"} ref={[context.parts.feedback]}>
          {feedback}
        </span>,
      ]}
    </div>
  );
}
/**
 * The `text` and `payload` forms and the `disclosure` variant: a native disclosure whose body
 * is a tree, or the verbatim source under a note. Serialization waits for the first expansion.
 */
function JsonTreeFrame(
  props: {
    data?: JsonValue;
    text?: string;
    payload?: unknown;
    defaultOpen?: boolean;
    onCopy?: (text: string) => Promise<void>;
    labels?: MaybeSignal<JsonTreeLabels>;
    children?: Child;
    name: string;
  } & Props,
  context: Context<typeof JsonTree>,
) {
  const {
    data,
    text,
    payload,
    defaultOpen = false,
    onCopy,
    labels,
    children,
    name,
    ...rest
  } = props;
  const body = signal<Child>(null);
  let loaded = false;
  const load = () => {
    if (loaded) return;
    loaded = true;
    const result = parseSource({ data, text, payload }, labels);
    body.value =
      "value" in result ? (
        <JsonTree data={result.value} name={name} defaultOpen onCopy={onCopy} labels={labels} />
      ) : (
        [
          <p ref={[context.parts.error]}>{result.note}</p>,
          <CodeBlock
            code={result.raw}
            language="json"
            onCopy={onCopy}
            ref={context.parts.source}
          />,
        ]
      );
  };
  if (defaultOpen) load();
  const attributes = partAttributes([context.parts.root, rest.ref], rest);
  return (
    <details
      {...rest}
      {...attributes}
      open={defaultOpen}
      onToggle={(event: Event) => {
        if ((event.currentTarget as HTMLDetailsElement).open) load();
      }}
      ref={[context.parts.root, rest.ref]}
    >
      {[
        <summary ref={[context.parts.heading]}>
          {children ?? derived(() => unwrap(labels)?.title ?? "JSON")}
        </summary>,
        <div ref={[context.parts.body]}>{body}</div>,
      ]}
    </details>
  );
}
JsonTree.meta = {
  name: "json-tree",
  style: defineStyleProps(jsonTreeOptions, { defaults: { variant: "tree" } }),
  parts: [
    "root",
    "heading",
    "body",
    "error",
    "source",
    "summary",
    "children",
    "property",
    "punctuation",
    "expander",
    "value",
    "copy",
    "feedback",
  ],
} as const;
