import { h, keyed, type Child } from "meowjsx";
import { derived, mapSignal, signal, unwrap, type MaybeSignal } from "meowjsx/signal";
import {
  ChatConversation,
  ChatMessage,
  ChatMessageList,
  ChatMessageListDate,
  ChatProcess,
  ChatReasoning,
  ChatTask,
  ChatToolCall,
  ComposerPanel,
  Icon,
  Inline,
  LayoutItem,
  Stack,
  Tag,
  TaskList,
  Text,
  TextShimmer,
  type WorkStatus,
  type TaskListEntry,
  ChatMessageAvatar,
  ChatTaskFooter,
  ChatComposerHint,
  ChatComposerTrailing,
} from "meowtail";
import type { RunStep } from "./console-parts";

/** How the agent worked during one turn: its thinking and its tool calls, under one summary line. */
export interface AgentProcess {
  /** The summary line: "Working · bun test settings", "Worked for 3m 12s · 4 steps". */
  label: string;
  /** Still working: the summary shimmers and the steps stay open. */
  active?: boolean;
  reasoning?: { label: string; text: string; active?: boolean };
  steps: readonly RunStep[];
  /** Latest output of the running step, shown under it. */
  live?: readonly string[];
}

/** What the agent submitted for review: a claim, kept apart from its reply and from acceptance. */
export interface AgentResult {
  title: string;
  summary: string;
  /** Leave it out for a result whose outcome nobody decided, such as an earlier one that was superseded. */
  state?: WorkStatus;
  /** Who or what the result waits on: "Waiting for your review". */
  statusLabel: string;
  /** Ordinary buttons or links, such as accept and send back. */
  actions?: Child;
}

export interface AgentTurn {
  id: string;
  /** Changes whenever the turn's content changes, so a live list re-renders only that turn. */
  version?: string;
  role: "user" | "assistant";
  author: string;
  timestamp?: string;
  /** For a person's message: what it references, shown under it. */
  context?: readonly string[];
  process?: AgentProcess;
  /** A plan the agent works through, with its own claims kept apart from verified state. */
  plan?: { title: string; items: readonly TaskListEntry[] };
  /** The reply itself: paragraphs, lists or a code block. */
  body?: Child;
  result?: AgentResult;
}

export interface AgentChatProps {
  label: string;
  /** A day or session divider above the first turn. */
  dateLabel?: string;
  /** As a signal the conversation stays mounted, keyed by turn id and version, keeping the draft. */
  turns: MaybeSignal<readonly AgentTurn[]>;
  /** The agent the composer talks to, shown in the composer. */
  agent: MaybeSignal<string>;
  placeholder?: string;
  /** What the agent is doing right now, shown above the composer while it works. */
  activity?: MaybeSignal<string | undefined>;
  /** How a message reaches the agent, under the composer: "Read at the agent's next start". */
  composerHint?: string;
  /**
   * Sends a message. Return a promise to keep the composer busy until it settles; resolving to
   * `false` keeps the draft, so a failed send is not lost.
   */
  onSend?: (text: string) => void | Promise<boolean | void>;
  /** Shown above the composer, such as why the last message was not sent. */
  notice?: Child;
  /** Context beside the conversation on a wide screen, such as the task's properties. */
  context?: Child;
  /** Available chat layout width at or below which the context panel is left out. */
  compactBelow?: number;
}

function ProcessView({ process }: { process: AgentProcess }) {
  return (
    <ChatProcess
      summary={process.label}
      open={process.active ?? false}
      icon={process.active ? "loader-circle" : "check"}
    >
      <Stack gap="group">
        {process.reasoning ? (
          <ChatReasoning
            activity={process.reasoning.label}
            text={process.reasoning.text}
            active={process.reasoning.active ?? false}
          />
        ) : null}
        {process.steps.map((step) => (
          <ChatToolCall
            density="row"
            tool={step.label}
            summary={step.summary}
            duration={step.duration}
            status={step.state}
            output={
              step.state === "running" && process.live?.length ? process.live.join("\n") : undefined
            }
            maxLines={6}
          />
        ))}
      </Stack>
    </ChatProcess>
  );
}

function TurnView({ turn }: { turn: AgentTurn }) {
  if (turn.role === "user")
    return (
      <ChatMessage role="user" author={turn.author} timestamp={turn.timestamp}>
        {turn.body}
        {turn.context?.length ? (
          <Inline gap="group" wrap justify="end">
            {turn.context.map((item) => (
              <Tag>{item}</Tag>
            ))}
          </Inline>
        ) : null}
      </ChatMessage>
    );
  return (
    <ChatMessage role="assistant" author={turn.author} timestamp={turn.timestamp} surface="none">
      <ChatMessageAvatar>
        <Icon name="terminal" size={14} />
      </ChatMessageAvatar>

      <Stack gap="section">
        {turn.process ? <ProcessView process={turn.process} /> : null}
        {turn.plan ? (
          <TaskList title={turn.plan.title} items={turn.plan.items} defaultOpen />
        ) : null}
        {turn.body}
        {turn.result ? (
          <ChatTask
            title={turn.result.title}
            status={turn.result.state}
            statusLabel={turn.result.statusLabel}
            replyText={turn.result.summary}
          >
            <ChatTaskFooter>{turn.result.actions}</ChatTaskFooter>
          </ChatTask>
        ) : null}
      </Stack>
    </ChatMessage>
  );
}

/**
 * A conversation with a coding agent. Each agent turn shows how it worked under one collapsible
 * line (its thinking and tool calls), then its plan, its reply and any result it submitted for
 * review; a person's turns carry what they reference. While the agent works, a live line sits
 * above the composer; the task's context sits beside it on a wide screen.
 */
export function AgentChat(props: AgentChatProps) {
  const compact = signal(false);
  let conversationPane: HTMLElement | undefined;
  let contextPane: HTMLElement | undefined;
  const observeWidth = (element: HTMLElement) => {
    const view = element.ownerDocument.defaultView;
    if (!view?.ResizeObserver) return;
    let mounted = true;
    let frame: number | undefined;
    let next = compact.value;
    const applyWidth = () => {
      if (compact.value === next) return;
      const tree = element.getRootNode() as Document | ShadowRoot;
      if (next && contextPane?.contains(tree.activeElement))
        (conversationPane?.querySelector("textarea") ?? conversationPane)?.focus({
          preventScroll: true,
        });
      compact.value = next;
    };
    const compactBelow = props.compactBelow ?? 960;
    queueMicrotask(() => {
      if (!mounted || !element.isConnected) return;
      next = element.clientWidth <= compactBelow;
      applyWidth();
    });
    const observer = new view.ResizeObserver(([entry]) => {
      if (!entry) return;
      next = entry.contentRect.width <= compactBelow;
      if (frame !== undefined || compact.value === next) return;
      frame = view.requestAnimationFrame(() => {
        frame = undefined;
        applyWidth();
      });
    });
    observer.observe(element);
    return () => {
      mounted = false;
      observer.disconnect();
      if (frame !== undefined) view.cancelAnimationFrame(frame);
    };
  };
  // The composer's name is fixed for the mount; the visible agent follows the signal.
  const agentName = unwrap(props.agent);
  const draft = signal("");
  const sending = signal(false);
  const send = () => {
    const text = draft.value;
    if (!text.trim() || sending.value) return;
    const result = props.onSend?.(text);
    if (!(result instanceof Promise)) {
      draft.value = "";
      return;
    }
    sending.value = true;
    void result
      .then((sent) => {
        if (sent !== false) draft.value = "";
      })
      .finally(() => {
        sending.value = false;
      });
  };
  const conversation = (
    <Stack gap="section" style={{ height: "100%" }}>
      <LayoutItem grow shrink style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
        <ChatConversation labels={{ viewport: props.label }}>
          <ChatMessageList aria-label={props.label}>
            {props.dateLabel ? <ChatMessageListDate>{props.dateLabel}</ChatMessageListDate> : null}
            {keyed(
              props.turns,
              (turn) => `${turn.id}:${turn.version ?? ""}`,
              (turn) => (
                <TurnView turn={turn.value} />
              ),
            )}
          </ChatMessageList>
        </ChatConversation>
      </LayoutItem>
      {/* Without a way to send, a read-only transcript shows no composer. */}
      {props.onSend ? (
        <Stack gap="group">
          {props.notice}
          <div role="status" aria-live="polite">
            {mapSignal(
              derived(() => unwrap(props.activity)),
              (activity) =>
                activity ? (
                  <Inline gap="group" align="center">
                    <Icon name="loader-circle" size={14} />
                    <Text variant="caption">
                      <TextShimmer text={activity} />
                    </Text>
                  </Inline>
                ) : null,
            )}
          </div>
          <ComposerPanel
            labels={{ input: `Message ${agentName}`, submit: "Send" }}
            layout="bar"

            placeholder={props.placeholder ?? `Message ${agentName}…`}
            value={draft}
            onValueChange={(value: string) => {
              draft.value = value;
            }}

            submitOn="enter"
            submitDisabled={sending}
            onSubmit={(event: SubmitEvent) => {
              event.preventDefault();
              send();
            }}
          >
            <ChatComposerHint>{props.composerHint}</ChatComposerHint>
            <ChatComposerTrailing>
              <Inline gap="group" align="center">
                <Icon name="terminal" size={14} />
                <Text variant="caption">{derived(() => unwrap(props.agent))}</Text>
              </Inline>
            </ChatComposerTrailing>
          </ComposerPanel>
        </Stack>
      ) : null}
    </Stack>
  );
  // The conversation mounts once; hiding context leaves its draft and scroll position in place.
  return props.context ? (
    <Inline gap="panel" align="stretch" wrap={false} style={{ height: "100%" }} ref={observeWidth}>
      <LayoutItem
        grow
        shrink
        tabIndex={-1}
        ref={(element: HTMLElement) => {
          conversationPane = element;
        }}
      >
        {conversation}
      </LayoutItem>
      <LayoutItem
        basis={232}
        shrink={false}
        ref={(element: HTMLElement) => {
          contextPane = element;
        }}
        style={{ display: mapSignal(compact, (narrow) => (narrow ? "none" : "block")) }}
      >
        {props.context}
      </LayoutItem>
    </Inline>
  ) : (
    conversation
  );
}
