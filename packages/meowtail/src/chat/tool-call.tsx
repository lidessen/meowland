import { h, type Child, type Context, type Props } from "meowjsx";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { chatToolCallOptions } from "./tool-call.options";
export { chatToolCallOptions } from "./tool-call.options";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";
// Fragment is required by the classic JSX transform for tool header content.
// eslint-disable-next-line no-unused-vars
import { Fragment } from "meowjsx";
import { Icon } from "../icons/icon";
import { Button } from "../components/button";
import { OutputBlock } from "../components/output-block";
import {
  executionStateLabel,
  executionStateStatus,
  executionStateTone,
  type ChatExecutionState,
} from "../shared/execution-state";
import { StatusDot } from "../components/status-dot";

/** The complete spelling remains supported for existing tool consumers. */
export type ChatToolCallState = ChatExecutionState;

export interface ChatToolCallLabels {
  input: string;
  output: string;
  emptyInput: string;
  emptyOutput: string;
  retry: string;
  cancel: string;
}

export interface ChatToolCallProps extends Props, ThemedProps<typeof chatToolCallOptions> {
  label: MaybeSignal<string>;
  /** Short target or action summary, visible while collapsed. */
  summary?: MaybeSignal<string | undefined>;
  /** How long the call took or has been running, such as "3m 11s"; it ends the header line. */
  duration?: MaybeSignal<string | undefined>;
  state?: MaybeSignal<ChatToolCallState>;
  /** The host's account of the state (who or what is being waited on, why it failed). */
  statusLabel?: MaybeSignal<string | undefined>;
  detail?: Child;
  icon?: Child;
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

/** One tool call in an assistant's work: what ran, on what, and how it ended. */
export function ChatToolCall(
  {
    children,
    label,
    summary,
    duration,
    state = "complete",
    statusLabel,
    detail,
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
  const stateWord = derived(() =>
    unwrap(statusLabel) === "" ? "" : executionStateLabel(unwrap(state)),
  );
  const fact = derived(() => unwrap(statusLabel) ?? "");
  const quietStatus = derived(() => unwrap(state) === "complete" && !unwrap(statusLabel));
  const reveals = collapsible && onActivate === undefined;
  const interactive = reveals || onActivate !== undefined;
  const payload = (kind: "input" | "output", text: MaybeSignal<string | undefined> | undefined) => (
    <div hidden={derived(() => unwrap(text) === undefined)} ref={parts[kind]}>
      <OutputBlock
        title={derived(() => copy.value[kind])}
        rows={derived(() => {
          const value = unwrap(text);
          return value === undefined || value === ""
            ? [kind === "input" ? copy.value.emptyInput : copy.value.emptyOutput]
            : value.split("\n");
        })}
        copyText={derived(() => unwrap(text) ?? "")}
        maxLines={maxLines}
        wrap
      />
    </div>
  );
  const hasBody =
    children !== undefined ||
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
      "data-tool-state": state,
      "data-tool-default-complete": derived(() => (quietStatus.value ? "true" : undefined)),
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
            {icon ?? <Icon name="box" />}
          </span>
          <span aria-hidden="true" ref={parts.mark}>
            <StatusDot
              variant="glyph"
              status={derived(() => executionStateStatus(unwrap(state)))}
            />
          </span>
          <strong ref={parts.label}>{label}</strong>
          {summary !== undefined ? (
            <span title={summary} hidden={derived(() => !unwrap(summary))} ref={parts.summary}>
              {summary}
            </span>
          ) : null}
          <span
            hidden={derived(() => !stateWord.value)}
            data-tone={derived(() => executionStateTone(unwrap(state)))}
            ref={parts.status}
          >
            <StatusDot status={derived(() => executionStateStatus(unwrap(state)))} />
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
      {detail ? <p ref={parts.detail}>{detail}</p> : null}
      {hasBody ? (
        <div ref={parts.body}>
          {input !== undefined ? payload("input", input) : null}
          {outputSummary !== undefined ? (
            <p hidden={derived(() => !unwrap(outputSummary))} ref={parts.outputSummary}>
              {outputSummary}
            </p>
          ) : null}
          {output !== undefined ? payload("output", output) : null}
          {children}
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
