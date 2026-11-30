import { h, type Child, type ComponentRenderContext } from "meowjsx";
import { mapSignal, signal } from "meowjsx/signal";
import {
  ChatConversation,
  ChatMessage,
  ChatMessageList,
  ChatMessageListDate,
  ChatReasoning,
  ChatToolCall,
  ComposerPanel,
  Icon,
  Inline,
  LayoutItem,
  Stack,
  TaskList,
  Text,
  type TaskListEntry,
} from "meowtail";
import type { RunStep } from "./console-parts";

export interface AgentTurn {
  id: string;
  role: "user" | "assistant";
  author: string;
  timestamp?: string;
  /** What the agent thought before acting; `active` while it is still thinking. */
  reasoning?: { label: string; text: string; active?: boolean };
  /** The tool calls of this turn, one line each. */
  steps?: readonly RunStep[];
  /** Latest output of the running step, shown under it. */
  live?: readonly string[];
  /** A plan the agent works through, with its own claims kept apart from verified state. */
  plan?: { title: string; items: readonly TaskListEntry[] };
  /** The reply itself: paragraphs, lists or a code block. */
  body?: Child;
}

export interface AgentChatProps {
  label: string;
  /** A day or session divider above the first turn. */
  dateLabel?: string;
  turns: readonly AgentTurn[];
  /** The agent the composer talks to, shown in the composer. */
  agent: string;
  placeholder?: string;
  onSend?: (text: string) => void;
  /** Context beside the conversation on a wide screen, such as the task's properties. */
  context?: Child;
  /** Width at or below which the context panel is left out. */
  compactBelow?: number;
}

/**
 * A conversation with a coding agent: turns that show reasoning, one-line tool calls, the plan
 * with the agent's claims and the reply, a composer under them, and the task's context beside it.
 */
export function AgentChat(props: AgentChatProps, context: ComponentRenderContext) {
  const compact = signal(false);
  if (typeof window !== "undefined" && window.matchMedia) {
    const query = window.matchMedia(`(max-width: ${props.compactBelow ?? 960}px)`);
    const sync = () => {
      compact.value = query.matches;
    };
    sync();
    query.addEventListener("change", sync);
    context.onCleanup(() => query.removeEventListener("change", sync));
  }
  const draft = signal("");
  const conversation = (
    <Stack gap="normal" style={{ height: "100%" }}>
      <LayoutItem grow shrink style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
        <ChatConversation ariaLabel={props.label}>
          <ChatMessageList ariaLabel={props.label}>
            {props.dateLabel ? <ChatMessageListDate label={props.dateLabel} /> : null}
            {props.turns.map((turn) => (
              <ChatMessage role={turn.role} author={turn.author} timestamp={turn.timestamp}>
                <Stack gap="compact">
                  {turn.reasoning ? (
                    <ChatReasoning
                      label={turn.reasoning.label}
                      text={turn.reasoning.text}
                      active={turn.reasoning.active ?? false}
                    />
                  ) : null}
                  {turn.steps?.map((step) => (
                    <ChatToolCall
                      density="row"
                      label={step.label}
                      summary={step.summary}
                      duration={step.duration}
                      state={step.state}
                      output={
                        step.state === "running" && turn.live?.length
                          ? turn.live.join("\n")
                          : undefined
                      }
                      maxLines={6}
                    />
                  ))}
                  {turn.plan ? (
                    <TaskList title={turn.plan.title} items={turn.plan.items} defaultOpen />
                  ) : null}
                  {turn.body}
                </Stack>
              </ChatMessage>
            ))}
          </ChatMessageList>
        </ChatConversation>
      </LayoutItem>
      <ComposerPanel
        layout="bar"
        inputLabel={`Message ${props.agent}`}
        placeholder={props.placeholder ?? `Message ${props.agent}…`}
        value={draft}
        onValueChange={(value: string) => {
          draft.value = value;
        }}
        submitLabel="Send"
        trailing={
          <Inline gap="compact" align="center">
            <Icon name="terminal" size={14} />
            <Text variant="caption">{props.agent}</Text>
          </Inline>
        }
        onSubmit={(event: SubmitEvent) => {
          event.preventDefault();
          if (!draft.value.trim()) return;
          props.onSend?.(draft.value);
          draft.value = "";
        }}
      />
    </Stack>
  );
  // The conversation mounts once; a narrow screen only hides the context, so the draft and the
  // scroll position survive a resize.
  return props.context ? (
    <Inline gap="relaxed" align="stretch" wrap={false} style={{ height: "100%" }}>
      <LayoutItem grow shrink>
        {conversation}
      </LayoutItem>
      <LayoutItem
        basis={232}
        shrink={false}
        style={{ display: mapSignal(compact, (narrow) => (narrow ? "none" : "block")) }}
      >
        {props.context}
      </LayoutItem>
    </Inline>
  ) : (
    conversation
  );
}
