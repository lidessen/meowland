import { h, type Context, type Props } from "meowjsx";
import { createPartScope, takeParts, type PartProps } from "../internal/part-scope";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { chatToolCallOptions } from "./tool-call.options";
export { chatToolCallOptions } from "./tool-call.options";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";
// Fragment is required by the classic JSX transform for tool header content.
// eslint-disable-next-line no-unused-vars
import { Fragment } from "meowjsx";
import { Icon, type IconName } from "../icons/icon";
import { Button } from "../components/button";
import { OutputBlock, OutputBlockTitle } from "../components/output-block";
import { workStatusLabel } from "../shared/work-status";
import { StatusDot, type WorkStatus } from "../components/status-dot";

export interface ChatToolCallLabels {
  input: string;
  output: string;
  emptyInput: string;
  emptyOutput: string;
  retry: string;
  cancel: string;
}

export interface ChatToolCallProps extends Props, ThemedProps<typeof chatToolCallOptions> {
  /** The tool's name, such as "Read" or "Run"; the verb leads the header line. */
  tool: MaybeSignal<string>;
  label?: never;
  /** Short target or action summary, visible while collapsed. */
  summary?: MaybeSignal<string | undefined>;
  /** How long the call took or has been running, such as "3m 11s"; it ends the header line. */
  duration?: MaybeSignal<string | undefined>;
  status?: MaybeSignal<WorkStatus>;
  state?: never;
  /** The host's account of the state (who or what is being waited on, why it failed). */
  statusLabel?: MaybeSignal<string | undefined>;
  detail?: never;
  /** The leading glyph that names the tool's type; unknown tools take `box`. */
  icon?: IconName;
  /** Tool payloads are inert text. Undefined omits a region; an empty string is explicit empty data. */
  input?: MaybeSignal<string | undefined>;
  output?: MaybeSignal<string | undefined>;
  outputSummary?: MaybeSignal<string | undefined>;
  maxLines?: number;
  /** Reveals this row's own body in place. */
  collapsible?: boolean;
  /** Runs the host's own action instead of revealing a body; the row keeps the row chrome. */
  onActivate?: () => void;
  /** Intent only. The host owns execution, pending state, permissions and the resulting status. */
  onRetry?: () => void;
  onCancel?: () => void;
  /** Whether the host currently offers this intent; unlike disabled, false hides it. */
  canRetry?: MaybeSignal<boolean>;
  canCancel?: MaybeSignal<boolean>;
  retryDisabled?: MaybeSignal<boolean>;
  cancelDisabled?: MaybeSignal<boolean>;
  labels?: MaybeSignal<Partial<ChatToolCallLabels>>;
}

const toolCall = createPartScope<Context<typeof ChatToolCall>["parts"]>("ChatToolCall");

/**
 * One tool call in an assistant's work: what ran, on what, and how it ended. Put a
 * `ChatToolCallDetail` among the children for a line under the header; the call lifts it out in
 * front of the body, and every other child is the body.
 */
export function ChatToolCall(
  {
    children,
    tool,
    summary,
    duration,
    status = "unknown",
    statusLabel,
    icon,
    input,
    output,
    outputSummary,
    maxLines,
    collapsible = false,
    onActivate,
    onRetry,
    onCancel,
    canRetry = true,
    canCancel = true,
    retryDisabled = false,
    cancelDisabled = false,
    labels,
    ref,
    ...props
  }: ChatToolCallProps,
  context: Context<typeof ChatToolCall>,
) {
  const copy = derived<ChatToolCallLabels>(() => ({
    input: "Input",
    output: "Output",
    emptyInput: "No input content",
    emptyOutput: "Empty output",
    retry: "Retry",
    cancel: "Cancel",
    ...unwrap(labels),
  }));
  const parts = context.parts;
  const {
    parts: [detail],
    rest: body,
  } = takeParts(children, ChatToolCallDetail);
  const stateWord = derived(() =>
    unwrap(statusLabel) === "" ? "" : workStatusLabel(unwrap(status)),
  );
  const fact = derived(() => unwrap(statusLabel) ?? "");
  const reveals = collapsible && onActivate === undefined;
  const interactive = reveals || onActivate !== undefined;
  const payload = (kind: "input" | "output", text: MaybeSignal<string | undefined> | undefined) => (
    <div hidden={derived(() => unwrap(text) === undefined)} ref={parts[kind]}>
      <OutputBlock
        rows={derived(() => {
          const value = unwrap(text);
          return value === undefined || value === ""
            ? [kind === "input" ? copy.value.emptyInput : copy.value.emptyOutput]
            : value.split("\n");
        })}
        copyText={derived(() => unwrap(text) ?? "")}
        maxLines={maxLines}
        wrap
      >
        <OutputBlockTitle>{derived(() => copy.value[kind])}</OutputBlockTitle>
      </OutputBlock>
    </div>
  );
  const hasBody =
    body.length > 0 ||
    input !== undefined ||
    output !== undefined ||
    outputSummary !== undefined ||
    onRetry !== undefined ||
    onCancel !== undefined;
  const headerProps = onActivate !== undefined ? { type: "button", onClick: onActivate } : null;
  return h(
    reveals ? "details" : "div",
    {
      ...props,
      className: props.className,
      "data-status": status,
      "data-tool-interactive": interactive ? "true" : undefined,
      "data-tool-collapsible": reveals ? "true" : undefined,
      ref: [parts.root, ref],
    },
    <>
      {h(
        onActivate !== undefined ? "button" : reveals ? "summary" : "div",
        { ...headerProps, ref: parts.header },
        <>
          <span aria-hidden="true" ref={parts.icon}>
            <Icon name={icon ?? "box"} />
          </span>
          <span aria-hidden="true" ref={parts.mark}>
            <StatusDot variant="glyph" status={status} />
          </span>
          <strong ref={parts.label}>{tool}</strong>
          {summary !== undefined ? (
            <span title={summary} hidden={derived(() => !unwrap(summary))} ref={parts.summary}>
              {summary}
            </span>
          ) : null}
          <span hidden={derived(() => !stateWord.value)} data-status={status} ref={parts.status}>
            <StatusDot status={status} />
            {stateWord}
          </span>
          {duration !== undefined ? (
            <span hidden={derived(() => !unwrap(duration))} ref={parts.duration}>
              {duration}
            </span>
          ) : null}
          <span hidden={derived(() => !fact.value)} ref={parts.fact}>
            {fact}
          </span>
          {interactive ? (
            <span aria-hidden="true" ref={parts.chevron}>
              <Icon name="chevron-right" />
            </span>
          ) : null}
        </>,
      )}
      <toolCall.Provider value={parts}>{detail}</toolCall.Provider>
      {hasBody ? (
        <div ref={parts.body}>
          {input !== undefined ? payload("input", input) : null}
          {outputSummary !== undefined ? (
            <p hidden={derived(() => !unwrap(outputSummary))} ref={parts.outputSummary}>
              {outputSummary}
            </p>
          ) : null}
          {output !== undefined ? payload("output", output) : null}
          {body}
          {onRetry || onCancel ? (
            <div
              hidden={derived(
                () => !(onRetry && unwrap(canRetry)) && !(onCancel && unwrap(canCancel)),
              )}
              ref={parts.actions}
            >
              {onRetry ? (
                <Button
                  variant="outline"
                  size="small"
                  hidden={derived(() => !unwrap(canRetry))}
                  disabled={derived(() => !unwrap(canRetry) || unwrap(retryDisabled))}
                  onClick={onRetry}
                >
                  {derived(() => copy.value.retry)}
                </Button>
              ) : null}
              {onCancel ? (
                <Button
                  variant="quiet"
                  size="small"
                  hidden={derived(() => !unwrap(canCancel))}
                  disabled={derived(() => !unwrap(canCancel) || unwrap(cancelDisabled))}
                  onClick={onCancel}
                >
                  {derived(() => copy.value.cancel)}
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </>,
  );
}

ChatToolCall.meta = {
  name: "chat-tool-call",
  parts: [
    "root",
    "header",
    "icon",
    "mark",
    "label",
    "summary",
    "status",
    "duration",
    "fact",
    "chevron",
    "detail",
    "body",
    "input",
    "output",
    "outputSummary",
    "actions",
  ],
  style: defineStyleProps(chatToolCallOptions, { defaults: { density: "auto" } }),
} as const;

/** A short note under the header that stays visible while the call is collapsed. */
export function ChatToolCallDetail(props: PartProps) {
  return toolCall.part("detail", "p", props);
}
