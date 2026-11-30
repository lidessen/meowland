import { h, type Child, type Context, type Props } from "meowjsx";
import { type MaybeSignal } from "meowjsx/signal";
import { Icon } from "../icons/icon";
import { StatusDot, type WorkStatus } from "./status-dot";

export interface WorkCardProps extends Props {
  title: Child;
  /** The host-supplied work fact; the words in `statusText` remain explicit. */
  status?: MaybeSignal<WorkStatus>;
  state?: never;
  /** Current status in words, for example "In progress: reviewing the record format". */
  statusText?: Child;
  /** A quiet extra fact after the status, for example "1 outcome linked". */
  detail?: Child;
  icon?: Child;
  /** Label of the open affordance; the whole card is the control. */
  action?: Child;
  className?: Props["className"];
}

/** A work reference inside a conversation: one control that opens the work's details. */
export function WorkCard(
  {
    title,
    status = "unknown",
    statusText,
    detail,
    icon,
    action = "Details",
    className,
    children,
    ref,
    ...props
  }: WorkCardProps,
  context: Context<typeof WorkCard>,
) {
  return (
    <button
      type="button"
      {...props}
      className={className}
      data-status={status}
      ref={[context.parts.root, ref]}
    >
      <span aria-hidden="true" ref={context.parts.icon}>
        {icon ?? <Icon name="file-text" />}
      </span>
      <span ref={context.parts.copy}>
        <strong ref={context.parts.title}>{title}</strong>
        {statusText !== undefined || detail !== undefined ? (
          <span ref={context.parts.status}>
            <StatusDot status={status} size={6} />
            <span data-work-card-status ref={context.parts.statusText}>
              {statusText}
            </span>
            {detail ? <span ref={context.parts.detail}>{detail}</span> : null}
          </span>
        ) : null}
        {children}
      </span>
      <span ref={context.parts.action}>
        {action}
        <Icon name="chevron-right" size={14} />
      </span>
    </button>
  );
}
WorkCard.meta = {
  name: "work-card",
  parts: ["root", "icon", "copy", "title", "status", "statusText", "detail", "action"],
} as const;
