import { composePartRef, h, type Child, type Context, type Props } from "meowjsx";
import { derived, unwrap, type MaybeSignal, type ReadableSignal } from "meowjsx/signal";
import { attachPartAttributes } from "../internal/part-attributes";

export type PresenceStatus = "online" | "busy" | "waiting" | "error" | "idle";

export interface ChatStatusState {
  readonly presence: ReadableSignal<PresenceStatus>;
}
export interface ChatStatusProps extends Props {
  label?: never;
  tone?: never;
  role?: never;
  /** Visible text that names the presence state. */
  children: Exclude<Child, undefined | null | boolean>;
  presence?: MaybeSignal<PresenceStatus>;
  render?: (props: Props, state: ChatStatusState) => Child;
}

/** Shows the connection or activity state of a conversation as a mark and a word. */
export function ChatStatus(
  { children, presence = "idle", render, ref, ...props }: ChatStatusProps,
  context: Context<typeof ChatStatus>,
) {
  const parts = context.parts;
  const state = { presence: derived(() => unwrap(presence)) };
  const bindings: Props = {
    ...props,
    role: "status",
    "data-presence": state.presence,
    ref: [composePartRef(parts.root), ref],
    children: [
      <i aria-hidden="true" ref={parts.dot} />,
      <span data-chat-status-label ref={parts.label}>
        {children}
      </span>,
    ],
  };
  attachPartAttributes(bindings);
  return render ? render(bindings, state) : <span {...bindings} />;
}

ChatStatus.meta = { name: "chat-status", parts: ["root", "dot", "label"] } as const;
