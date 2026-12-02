import { h, type Context, type Props } from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";
import { OutputBlock, OutputBlockTitle, type OutputBlockLabels } from "./output-block";
import { StatusDot } from "./status-dot";

export interface TerminalBlockLabels extends OutputBlockLabels {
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
export interface TerminalBlockProps extends Props {
  /** Live built-in copy: the run state, the empty output and the output block's own text. */
  labels?: MaybeSignal<TerminalBlockLabels>;
  command: string;
  cwd?: string;
  /** A Signal streams new output without remounting the terminal. */
  output?: MaybeSignal<string>;
  running?: boolean;
  exitCode?: number | null;
  signal?: string;
  maxLines?: number;
  copyText?: string;
  onCopy?: (text: string) => Promise<void>;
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
/** A command and its output, with the exit status. */
export function TerminalBlock(
  {
    command,
    cwd,
    output = "",
    running = false,
    exitCode,
    signal,
    maxLines,
    copyText,
    onCopy,
    labels,
    ref,
    ...props
  }: TerminalBlockProps,
  context: Context<typeof TerminalBlock>,
) {
  const words = derived(() => unwrap(labels));
  const status = derived(() => {
    return running
      ? (words.value?.running ?? "Running")
      : signal
        ? (words.value?.signal?.(signal) ?? `Signal ${signal}`)
        : exitCode === 0
          ? (words.value?.completed ?? "Completed")
          : typeof exitCode === "number"
            ? (words.value?.exitCode?.(exitCode) ?? `Exit code ${exitCode}`)
            : (words.value?.unknown ?? "Unknown exit status");
  });
  const failed = !running && (Boolean(signal) || (typeof exitCode === "number" && exitCode !== 0));
  const state = running ? "running" : failed ? "error" : exitCode === 0 ? "success" : "warning";
  const rows = derived(() => {
    const current = unwrap(output);
    return current ? terminalSpans(current) : [];
  });
  const hasBody = derived(
    () => !running || rows.value.some((row) => row.some((span) => span.text.trim() !== "")),
  );
  const commandLines = (command.endsWith("\n") ? command.slice(0, -1) : command).split("\n");
  const directory =
    cwd
      ?.replace(/[/\\]+$/, "")
      .split(/[/\\]/)
      .pop() ||
    cwd ||
    "$";
  return (
    <div
      {...props}
      data-terminal-body={derived(() => (hasBody.value ? "true" : "false"))}
      ref={[context.parts.root, ref]}
    >
      <OutputBlock
        copyText={copyText ?? output}
        stickToEnd
        scrollHeader
        maxLines={maxLines}
        onCopy={onCopy}
        labels={derived(() => ({
          ...words.value,
          empty: running
            ? (words.value?.waiting ?? "Waiting for output")
            : (words.value?.empty ?? "No output"),
        }))}
        rows={derived(() =>
          rows.value.length
            ? rows.value.map((row) =>
                row.map((span) => (
                  <span
                    data-ansi-color={span.color}
                    data-ansi-bold={span.bold ? "true" : undefined}
                    ref={context.parts.span}
                  >
                    {span.text}
                  </span>
                )),
              )
            : [],
        )}
      >
        <OutputBlockTitle>
          {
            <div>
              <div ref={context.parts.prompt}>
                <span ref={context.parts.runStateLabel}>{status}</span>
                {commandLines.map((line, index) => (
                  <div ref={context.parts.promptLine}>
                    {index === 0 ? (
                      <span ref={context.parts.runState}>
                        <StatusDot status={state} variant={running ? "glyph" : "dot"} />
                      </span>
                    ) : null}
                    <span title={index === 0 && cwd ? cwd : undefined} ref={context.parts.cwd}>
                      {index === 0 ? directory : "$"}
                    </span>
                    <span title={line} ref={context.parts.command}>
                      {line || "​"}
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
          }
        </OutputBlockTitle>
      </OutputBlock>
    </div>
  );
}
TerminalBlock.meta = {
  name: "terminal-block",
  parts: [
    "root",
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
