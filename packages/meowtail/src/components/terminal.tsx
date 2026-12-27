import {
  composePartRef,
  h,
  keyed,
  useContext,
  type Child,
  type Props,
  type Context,
} from "meowjsx";
import {
  derived,
  isSignal,
  mapSignal,
  signal,
  unwrap,
  type MaybeSignal,
  type ReadableSignal,
} from "meowjsx/signal";
import { copyTextToClipboard } from "../clipboard";
import { createAnnouncements } from "../internal/announcer";
import { createPartScope } from "../internal/part-scope";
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

const outputScope = createPartScope<Context<typeof Terminal>["parts"]>("Terminal");

export function TerminalTitle(props: TerminalTitleProps) {
  return outputScope.part("title", "div", props);
}

export interface TerminalSpan {
  text: string;
  color?: number;
  bold: boolean;
}
function sliceWindow<T>(items: readonly T[], win: ReturnType<typeof terminalWindow>) {
  const empty: readonly T[] = [];
  return win.hidden
    ? {
        head: { start: 0, items: items.slice(0, win.head) },
        middle: { start: win.head, items: items.slice(win.head, items.length - win.tail) },
        tail: { start: items.length - win.tail, items: items.slice(items.length - win.tail) },
      }
    : {
        head: { start: 0, items },
        middle: { start: 0, items: empty },
        tail: { start: 0, items: empty },
      };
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
  let lastOutput: string | undefined;
  let lastSpans: readonly (readonly TerminalSpan[])[] = [];
  const parseSpans = (text: string) => {
    if (text !== lastOutput) {
      lastOutput = text;
      lastSpans = text ? terminalSpans(text) : [];
    }
    return lastSpans;
  };
  const spanSource = isSignal<string>(output) ? mapSignal(output, parseSpans) : undefined;
  const staticSpans = spanSource ? [] : parseSpans(output);
  const hasBody = spanSource
    ? derived(
        () =>
          !running || spanSource.value.some((row) => row.some((span) => span.text.trim() !== "")),
      )
    : !running || staticSpans.some((row) => row.some((span) => span.text.trim() !== ""));
  const renderLine = (content: Child) => <div ref={context.parts.line}>{content}</div>;
  const renderStaticSpan = (span: TerminalSpan) => (
    <span
      data-ansi-color={span.color}
      data-ansi-bold={span.bold ? "true" : undefined}
      ref={context.parts.span}
    >
      {span.text}
    </span>
  );
  const renderDynamic = <T,>(
    source: ReadableSignal<readonly T[]>,
    renderItem: (item: ReadableSignal<{ index: number; value: T }>) => Child,
  ) => {
    const win = derived(() => terminalWindow(source.value.length, maxLines));
    const section = (part: "head" | "middle" | "tail") =>
      keyed(
        derived(() => {
          const { start, items } = sliceWindow(source.value, win.value)[part];
          return items.map((value, offset) => ({ index: start + offset, value }));
        }),
        (entry) => entry.index,
        (entry) => renderLine(renderItem(entry)),
      );
    return {
      empty: derived(() => (source.value.length === 0 ? words.value.empty : null)),
      head: section("head"),
      middle: section("middle"),
      tail: section("tail"),
      hidden: derived(() => win.value.hidden === 0),
      showMiddle: derived(() => words.value.showMiddle(win.value.hidden)),
    };
  };
  const renderStatic = <T,>(items: readonly T[], renderItem: (item: T) => Child) => {
    const win = terminalWindow(items.length, maxLines);
    const parts = sliceWindow(items, win);
    return {
      empty: items.length === 0 ? derived(() => words.value.empty) : null,
      head: parts.head.items.map((item) => renderLine(renderItem(item))),
      middle: parts.middle.items.map((item) => renderLine(renderItem(item))),
      tail: parts.tail.items.map((item) => renderLine(renderItem(item))),
      hidden: win.hidden === 0,
      showMiddle: derived(() => words.value.showMiddle(win.hidden)),
    };
  };
  const body =
    givenRows !== undefined
      ? isSignal<readonly Child[]>(givenRows)
        ? renderDynamic(
            mapSignal(givenRows, (items) => items),
            (row) => derived(() => row.value.value),
          )
        : renderStatic(givenRows, (child) => child)
      : spanSource
        ? renderDynamic(spanSource, (row) =>
            keyed(
              derived(() => row.value.value.map((value, index) => ({ index, value }))),
              (span) => span.index,
              (span) => (
                <span
                  data-ansi-color={derived(() => span.value.value.color)}
                  data-ansi-bold={derived(() => (span.value.value.bold ? "true" : undefined))}
                  ref={context.parts.span}
                >
                  {derived(() => span.value.value.text)}
                </span>
              ),
            ),
          )
        : renderStatic(staticSpans, (row) => row.map(renderStaticSpan));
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
        commandMode
          ? typeof hasBody === "boolean"
            ? String(hasBody)
            : derived(() => String(hasBody.value))
          : undefined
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
            {body.empty}
            {body.head}
            <details hidden={body.hidden} ref={context.parts.fold}>
              <summary ref={context.parts.toggle}>
                <span data-fold-closed>{body.showMiddle}</span>
                <span data-fold-open>{derived(() => words.value.hideMiddle)}</span>
              </summary>
              {body.middle}
            </details>
            {body.tail}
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
