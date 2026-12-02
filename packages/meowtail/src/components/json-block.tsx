import { h, type Child, type Props, type Context } from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal } from "meowjsx/signal";
import { CodeBlock } from "./code-block";

export interface JsonBlockLabels {
  /** The disclosure's text when there are no children. Defaults to "JSON". */
  title?: string;
  /** The note above text that is not valid JSON. Defaults to "Invalid JSON; showing the original text.". */
  invalid?: string;
  /** The note above a payload that cannot be serialized. Defaults to a text-representation note. */
  unserializable?: string;
}
export type JsonBlockProps = Props & {
  label?: never;
  /** Live built-in copy: the disclosure text and the parse notes. */
  labels?: MaybeSignal<JsonBlockLabels>;
  defaultOpen?: boolean;
  onCopy?: (text: string) => Promise<void>;
} & ({ text: string; payload?: never } | { payload: unknown; text?: never });
/**
 * A collapsible block that shows a JSON value as a tree. Serialization and rendering wait for
 * expansion. Invalid text remains verbatim.
 */
export function JsonBlock(
  { text, payload, children, defaultOpen = false, onCopy, labels, ...props }: JsonBlockProps,
  context: Context<typeof JsonBlock>,
) {
  const body = signal<Child>(null);
  let loaded = false;
  const load = () => {
    if (loaded) return;
    loaded = true;
    let content = text ?? "";
    let error = "";
    if (text !== undefined) {
      try {
        JSON.parse(text);
      } catch {
        error = unwrap(labels)?.invalid ?? "Invalid JSON; showing the original text.";
      }
    } else {
      try {
        content = JSON.stringify(payload, null, 2) ?? String(payload);
      } catch {
        content = String(payload);
        error =
          unwrap(labels)?.unserializable ??
          "Cannot serialize to JSON; showing the value's text representation.";
      }
    }
    body.value = [
      error ? <p ref={[context.parts.error]}>{error}</p> : null,
      <CodeBlock code={content} language="json" onCopy={onCopy} />,
    ];
  };
  if (defaultOpen) load();
  return (
    <details
      {...props}
      open={defaultOpen}
      onToggle={(event: Event) => {
        if ((event.currentTarget as HTMLDetailsElement).open) load();
      }}
      ref={[context.parts.root, props.ref]}
    >
      {[
        <summary ref={[context.parts.summary]}>
          {children ?? derived(() => unwrap(labels)?.title ?? "JSON")}
        </summary>,
        <div ref={[context.parts.body]}>{body}</div>,
      ]}
    </details>
  );
}
JsonBlock.meta = { name: "json-block", parts: ["root", "summary", "body", "error"] } as const;
