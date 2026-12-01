import { h, type Context, type Props } from "meowjsx";
import { createPartScope, type PartProps } from "../internal/part-scope";

export interface ChatHeaderProps extends Props {
  eyebrow?: string;
  title: string;
  description?: never;
  status?: never;
  actions?: never;
  className?: Props["className"];
}

const header = createPartScope<Context<typeof ChatHeader>["parts"]>("ChatHeader");

/**
 * The top of a conversation: its title, with optional `ChatHeaderDescription` and
 * `ChatHeaderControls` (holding `ChatHeaderStatus` and `ChatHeaderActions`) as children.
 */
export function ChatHeader(
  { eyebrow, title, className, children, ref, ...props }: ChatHeaderProps,
  context: Context<typeof ChatHeader>,
) {
  const parts = context.parts;
  return (
    <header {...props} className={className} ref={[parts.root, ref]}>
      <div ref={parts.identity}>
        {eyebrow ? <span ref={parts.eyebrow}>{eyebrow}</span> : null}
        <h2 ref={parts.title}>{title}</h2>
      </div>
      <header.Provider value={parts}>{children}</header.Provider>
    </header>
  );
}

ChatHeader.meta = {
  name: "chat-header",
  parts: ["root", "identity", "eyebrow", "title", "description", "controls", "status", "actions"],
} as const;

/** One line of purpose under the title. */
export function ChatHeaderDescription(props: PartProps) {
  return header.part("description", "p", props);
}
/** Groups the status and the actions at the header's end. */
export function ChatHeaderControls(props: PartProps) {
  return header.part("controls", "div", props);
}
/** The conversation's state, such as a connection badge. */
export function ChatHeaderStatus(props: PartProps) {
  return header.part("status", "div", props);
}
/** Conversation-level actions. */
export function ChatHeaderActions(props: PartProps) {
  return header.part("actions", "div", props);
}
