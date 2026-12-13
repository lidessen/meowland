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
import { StatusDot } from "./status-dot";
import { HostContext, hostEdgeSignal } from "../shared/host-context";

export interface TerminalLabels {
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
  /** The run state while `running`. Defaults to "Running". */
  running?: string;
  /** The run state after exit code 0. Defaults to "Completed". */
  completed?: string;
  /** The run state after a signal. Defaults to "Signal TERM". */
  signal?: (signal: string) => string;
  /** The run state after a non-zero exit. Defaults to "Exit code 1". */
  exitCode?: (code: number) => string;
  /** The run state when the exit is unknown. Defaults to "Unknown exit status". */
  unknown?: string;
  /** The empty output while `running`; `empty` covers a finished run. Defaults to "Waiting for output". */
  waiting?: string;
}

export interface TerminalProps extends Props {
  /** A command line. With it the terminal shows the prompt, the run state and the exit status. */
  command?: string;
  /** The directory the command ran in; the prompt shows its last segment. */
  cwd?: string;
  /** Terminal text with basic SGR styling. A Signal streams new output without remounting. */
  output?: MaybeSignal<string>;
  /** The command is still running. */
  running?: boolean;
  exitCode?: number | null;
  /** The signal that ended the command, such as "TERM". */
  signal?: string;
  /** Output as ready rows, for output that is not terminal text. Takes the place of `output`. */
  rows?: MaybeSignal<readonly Child[]>;
  /** What copying puts on the clipboard. Defaults to `output`. */
  copyText?: MaybeSignal<string>;
  maxLines?: number;
  /** Wrap prose-like tool output; code and terminal output keep their existing horizontal scroll. */
  wrap?: boolean;
  emptyText?: never;
  onCopy?: (text: string) => Promise<void>;
  /** Follow appended log output until the reader scrolls away. Defaults to on with a `command`. */
  stickToEnd?: boolean;
  /** A long command header can scroll independently of the output body. Defaults to on with a `command`. */
  scrollHeader?: boolean;
  /** Live accessible name, copy button text and copy feedback. */
  labels?: MaybeSignal<TerminalLabels>;
}

export interface TerminalTitleProps extends Props {
  render?: (props: Props) => Child;
}

const outputScope = createContext<Context<typeof Terminal>["parts"] | null>(null);

export function TerminalTitle({ render, ref, ...props }: TerminalTitleProps) {
  const parts = useContext(outputScope);
  if (!parts) throw new Error("TerminalTitle requires an Terminal");
  const bindings: Props = { ...props, ref: [composePartRef(parts.title), ref] };
  return render ? render(bindings) : <div {...bindings} />;
}

export interface TerminalSpan {
  text: string;
  color?: number;
  bold: boolean;
}
/** Basic SGR styling only. Unknown controls remain literal; copying uses the original bytes. */
export function terminalSpans(text: string): TerminalSpan[][] {
  const rows: TerminalSpan[][] = [[]];
  let color: number | undefined;
  let bold = false;
  const append = (value: string) =>
    value.split("\n").forEach((part, index) => {
      if (index) rows.push([]);
      rows[rows.length - 1]!.push({ text: part, color, bold });
    });
  // ANSI SGR sequences intentionally begin with the ESC control byte.
  // eslint-disable-next-line no-control-regex
  const sgr = /\u001b\[([0-9;]*)m/g;
  let position = 0;
  for (const match of text.matchAll(sgr)) {
    append(text.slice(position, match.index));
    const codes = match[1] === "" ? [0] : match[1]!.split(";").map(Number);
    if (
      codes.every(
        (code) =>
          [0, 1, 22, 39].includes(code) || (code >= 30 && code <= 37) || (code >= 90 && code <= 97),
      )
    ) {
      for (const code of codes) {
        if (code === 0) {
          color = undefined;
          bold = false;
        } else if (code === 1) bold = true;
        else if (code === 22) bold = false;
        else if (code === 39) color = undefined;
        else color = code;
      }
    } else append(match[0]);
    position = match.index! + match[0].length;
  }
  append(text.slice(position));
  if (rows.length > 1 && rows[rows.length - 1]!.every((span) => span.text === "")) rows.pop();
  return rows;
}
/** A display cap hides only the middle; copying always uses the complete payload. */
export function terminalWindow(length: number, maxLines = 16) {
  const limit = Number.isFinite(maxLines) ? Math.max(2, Math.floor(maxLines)) : length;
  const head = Math.ceil(limit / 2);
  const tail = Math.floor(limit / 2);
  return { head, tail, hidden: Math.max(0, length - limit) };
}

export function Terminal(
  {
    children,
    command,
    cwd,
    output = "",
    running = false,
    exitCode,
    signal: exitSignal,
    rows: givenRows,
    copyText,
    maxLines,
    wrap = false,
    onCopy,
    stickToEnd = command !== undefined,
    scrollHeader = command !== undefined,
    labels,
    ref,
    ...props
  }: TerminalProps,
  context: Context<typeof Terminal>,
) {
  const hostEdge = hostEdgeSignal(useContext(HostContext));
  const feedback = signal("");
  const busy = signal(false);
  const copyFailed = signal(false);
  const announcements = createAnnouncements(context.runtime);
  const words = derived(() => ({
    content: "Output content",
    copy: "Copy",
    copied: "Copied",
    copyFailed: "Copy failed; select the text manually.",
    empty: running ? "Waiting for output" : commandMode ? "No output" : "No content",
    showMiddle: (hidden: number) => `Show the ${hidden} hidden middle lines`,
    hideMiddle: "Hide the middle lines",
    ...unwrap(labels),
    ...(commandMode && running && unwrap(labels)?.waiting
      ? { empty: unwrap(labels)!.waiting! }
      : {}),
  }));
  let disposed = false;
  context.onCleanup(() => {
    disposed = true;
  });
  const copy = async () => {
    if (busy.value) return;
    busy.value = true;
    copyFailed.value = false;
    feedback.value = "";
    try {
      await (onCopy ?? copyTextToClipboard)(unwrap(copyText ?? output));
      if (!disposed) {
        feedback.value = words.value.copied;
        announcements.announce(feedback.value);
      }
    } catch {
      if (!disposed) {
        copyFailed.value = true;
        feedback.value = words.value.copyFailed;
        announcements.announce(feedback.value, "assertive");
      }
    } finally {
      if (!disposed) busy.value = false;
    }
  };
  const commandMode = command !== undefined;
  const status = derived(() => {
    const text = unwrap(labels);
    return running
      ? (text?.running ?? "Running")
      : exitSignal
        ? (text?.signal?.(exitSignal) ?? `Signal ${exitSignal}`)
        : exitCode === 0
          ? (text?.completed ?? "Completed")
          : typeof exitCode === "number"
            ? (text?.exitCode?.(exitCode) ?? `Exit code ${exitCode}`)
            : (text?.unknown ?? "Unknown exit status");
  });
  const failed =
    !running && (Boolean(exitSignal) || (typeof exitCode === "number" && exitCode !== 0));
  const runState = running ? "running" : failed ? "error" : exitCode === 0 ? "success" : "warning";
  const spanRows = derived(() => {
    const current = unwrap(output);
    return current ? terminalSpans(current) : [];
  });
  const rows = derived<readonly Child[]>(() =>
    givenRows !== undefined
      ? unwrap(givenRows)
      : spanRows.value.map((row) =>
          row.map((span) => (
            <span
              data-ansi-color={span.color}
              data-ansi-bold={span.bold ? "true" : undefined}
              ref={context.parts.span}
            >
              {span.text}
            </span>
          )),
        ),
  );
  const hasBody = derived(
    () => !running || spanRows.value.some((row) => row.some((span) => span.text.trim() !== "")),
  );
  const window = derived(() => terminalWindow(unwrap(rows).length, maxLines));
  const renderRows = (items: readonly Child[]) =>
    items.map((row) => <div ref={context.parts.line}>{row}</div>);
  const commandLines = (command?.endsWith("\n") ? command.slice(0, -1) : (command ?? "")).split(
    "\n",
  );
  const directory =
    cwd
      ?.replace(/[/\\]+$/, "")
      .split(/[/\\]/)
      .pop() ||
    cwd ||
    "$";
  const prompt = commandMode ? (
    <div>
      <div ref={context.parts.prompt}>
        <span ref={context.parts.runStateLabel}>{status}</span>
        {commandLines.map((line, index) => (
          <div ref={context.parts.promptLine}>
            {index === 0 ? (
              <span ref={context.parts.runState}>
                <StatusDot status={runState} variant={running ? "glyph" : "dot"} />
              </span>
            ) : null}
            <span title={index === 0 && cwd ? cwd : undefined} ref={context.parts.cwd}>
              {index === 0 ? directory : "$"}
            </span>
            <span title={line} ref={context.parts.command}>
              {line || "\u200b"}
            </span>
          </div>
        ))}
      </div>
      {!running && (failed || exitCode !== 0) ? (
        <span
          data-terminal-error={failed ? "true" : undefined}
          data-status={failed ? "error" : "unknown"}
          ref={context.parts.status}
        >
          <StatusDot status={failed ? "error" : "unknown"} />
          {status}
        </span>
      ) : null}
    </div>
  ) : null;
  const headerContents = [
    prompt ? <div ref={context.parts.title}>{prompt}</div> : null,
    <outputScope.Provider value={context.parts}>{children}</outputScope.Provider>,
    <button
      type="button"
      aria-busy={derived(() => (busy.value ? "true" : undefined))}
      data-pending={busy}
      data-error={copyFailed}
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
      data-host-edge={hostEdge}
      data-terminal-body={
        commandMode ? derived(() => (hasBody.value ? "true" : "false")) : undefined
      }
      stickToEnd={stickToEnd}
      render={(bindings) => <section {...bindings} />}
      ref={[composePartRef(context.parts.root), announcements.attach, ref]}
    >
      <HostContext.Provider value="contained">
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
      </HostContext.Provider>
    </ScrollArea>
  );
}
Terminal.meta = {
  name: "terminal",
  parts: [
    "root",
    "header",
    "title",
    "actions",
    "body",
    "line",
    "fold",
    "toggle",
    "feedback",
    "prompt",
    "promptLine",
    "cwd",
    "runState",
    "runStateLabel",
    "command",
    "status",
    "span",
  ],
} as const;
