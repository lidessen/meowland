import { h, type Context, type Props } from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";
import { Icon, type IconName } from "../icons/icon";

export interface ChatProcessProps extends Props {
  /** The summary line that stays visible while the process is collapsed. */
  summary: string;
  label?: never;
  /** A leading glyph that replaces the chevron; the chevron turns up while open. */
  icon?: IconName;
  open?: MaybeSignal<boolean>;
}

/** A collapsible row for work that happened between messages, with its details inside. */
export function ChatProcess(
  { summary, icon, children, open, ref, ...props }: ChatProcessProps,
  context: Context<typeof ChatProcess>,
) {
  const parts = context.parts;
  return (
    <details
      {...props}
      open={open === undefined ? undefined : derived(() => unwrap(open))}
      data-process-icon={icon ? "custom" : undefined}
      ref={[parts.root, ref]}
    >
      <summary ref={parts.summary}>
        <span aria-hidden="true" ref={parts.icon}>
          <Icon name={icon ?? "chevron-right"} />
        </span>
        {icon ? (
          <span aria-hidden="true" ref={parts.expandedIcon}>
            <Icon name="chevron-up" />
          </span>
        ) : null}
        <span ref={parts.label}>{summary}</span>
      </summary>
      <div ref={parts.body}>{children}</div>
    </details>
  );
}

ChatProcess.meta = {
  name: "chat-process",
  parts: ["root", "summary", "icon", "expandedIcon", "label", "body"],
} as const;
