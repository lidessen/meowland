import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Props,
  type Context,
} from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal } from "meowjsx/signal";
import { copyTextToClipboard } from "../clipboard";
import { createAnnouncements } from "../internal/announcer";
import { ScrollArea, ScrollAreaContent, ScrollAreaViewport } from "./scroll-area";

export interface OutputBlockLabels {
  /** The scrollable output region's accessible name. Defaults to "Output content". */
  content?: string;
  /** The copy button's text. Defaults to "Copy". */
  copy?: string;
  /** The text and announcement after a copy. Defaults to "Copied". */
  copied?: string;
  /** The text and announcement when copying fails. Defaults to a manual-copy hint. */
  copyFailed?: string;
  /** The text shown when there are no rows. Defaults to "No content". */
  empty?: string;
  /** The disclosure text for the hidden middle lines. Defaults to "Show the 12 hidden middle lines". */
  showMiddle?: (hidden: number) => string;
  /** The disclosure text once the middle lines are open. Defaults to "Hide the middle lines". */
  hideMiddle?: string;
}

export interface OutputBlockProps extends Props {
  rows: MaybeSignal<readonly Child[]>;
  copyText: MaybeSignal<string>;
  maxLines?: number;
  /** Wrap prose-like tool output; code and terminal output keep their existing horizontal scroll. */
  wrap?: boolean;
  emptyText?: never;
  onCopy?: (text: string) => Promise<void>;
  /** Follow appended log output until the reader scrolls away. */
  stickToEnd?: boolean;
  /** A long command header can scroll independently of the output body. */
  scrollHeader?: boolean;
  /** Live accessible name, copy button text and copy feedback. */
  labels?: MaybeSignal<OutputBlockLabels>;
}

export interface OutputBlockTitleProps extends Props {
  render?: (props: Props) => Child;
}

const outputScope = createContext<Context<typeof OutputBlock>["parts"] | null>(null);

export function OutputBlockTitle({ render, ref, ...props }: OutputBlockTitleProps) {
  const parts = useContext(outputScope);
  if (!parts) throw new Error("OutputBlockTitle requires an OutputBlock");
  const bindings: Props = { ...props, ref: [composePartRef(parts.title), ref] };
  return render ? render(bindings) : <div {...bindings} />;
}

/** A display cap hides only the middle; copying always uses the complete payload. */
export function outputWindow(length: number, maxLines = 16) {
  const limit = Number.isFinite(maxLines) ? Math.max(2, Math.floor(maxLines)) : length;
  const head = Math.ceil(limit / 2);
  const tail = Math.floor(limit / 2);
  return { head, tail, hidden: Math.max(0, length - limit) };
}

export function OutputBlock(
  {
    children,
    rows,
    copyText,
    maxLines,
    wrap = false,
    onCopy,
    stickToEnd = false,
    scrollHeader = false,
    labels,
    ref,
    ...props
  }: OutputBlockProps,
  context: Context<typeof OutputBlock>,
) {
  const feedback = signal("");
  const busy = signal(false);
  const failed = signal(false);
  const announcements = createAnnouncements(context.runtime);
  const words = derived(() => ({
    content: "Output content",
    copy: "Copy",
    copied: "Copied",
    copyFailed: "Copy failed; select the text manually.",
    empty: "No content",
    showMiddle: (hidden: number) => `Show the ${hidden} hidden middle lines`,
    hideMiddle: "Hide the middle lines",
    ...unwrap(labels),
  }));
  let disposed = false;
  context.onCleanup(() => {
    disposed = true;
  });
  const copy = async () => {
    if (busy.value) return;
    busy.value = true;
    failed.value = false;
    feedback.value = "";
    try {
      await (onCopy ?? copyTextToClipboard)(unwrap(copyText));
      if (!disposed) {
        feedback.value = words.value.copied;
        announcements.announce(feedback.value);
      }
    } catch {
      if (!disposed) {
        failed.value = true;
        feedback.value = words.value.copyFailed;
        announcements.announce(feedback.value, "assertive");
      }
    } finally {
      if (!disposed) busy.value = false;
    }
  };
  const window = derived(() => outputWindow(unwrap(rows).length, maxLines));
  const renderRows = (items: readonly Child[]) =>
    items.map((row) => <div ref={context.parts.line}>{row}</div>);
  const headerContents = [
    <outputScope.Provider value={context.parts}>{children}</outputScope.Provider>,
    <button
      type="button"
      aria-busy={derived(() => (busy.value ? "true" : undefined))}
      data-pending={busy}
      data-error={failed}
      onClick={copy}
      ref={context.parts.actions}
    >
      {derived(() => words.value.copy)}
    </button>,
  ];
  const header = scrollHeader ? (
    <ScrollArea>
      <ScrollAreaViewport ref={composePartRef(context.parts.header)}>
        <ScrollAreaContent>{headerContents}</ScrollAreaContent>
      </ScrollAreaViewport>
    </ScrollArea>
  ) : (
    <div ref={context.parts.header}>{headerContents}</div>
  );
  return (
    <ScrollArea
      {...props}
      data-output-wrap={wrap ? "true" : undefined}
      stickToEnd={stickToEnd}
      render={(bindings) => <section {...bindings} />}
      ref={[composePartRef(context.parts.root), announcements.attach, ref]}
    >
      {header}
      <ScrollAreaViewport
        tabIndex={0}
        aria-label={derived(() => words.value.content)}
        ref={composePartRef(context.parts.body)}
      >
        <ScrollAreaContent>
          {derived(() => {
            const values = unwrap(rows);
            return values.length === 0
              ? words.value.empty
              : renderRows(window.value.hidden ? values.slice(0, window.value.head) : values);
          })}
          <details hidden={derived(() => window.value.hidden === 0)} ref={context.parts.fold}>
            <summary ref={context.parts.toggle}>
              <span data-fold-closed>
                {derived(() => words.value.showMiddle(window.value.hidden))}
              </span>
              <span data-fold-open>{derived(() => words.value.hideMiddle)}</span>
            </summary>
            {derived(() => {
              const values = unwrap(rows);
              return window.value.hidden
                ? renderRows(values.slice(window.value.head, values.length - window.value.tail))
                : null;
            })}
          </details>
          {derived(() =>
            window.value.hidden ? renderRows(unwrap(rows).slice(-window.value.tail)) : null,
          )}
        </ScrollAreaContent>
      </ScrollAreaViewport>
      <span ref={context.parts.feedback}>{feedback}</span>
    </ScrollArea>
  );
}
OutputBlock.meta = {
  name: "output-block",
  parts: ["root", "header", "title", "actions", "body", "line", "fold", "toggle", "feedback"],
} as const;
