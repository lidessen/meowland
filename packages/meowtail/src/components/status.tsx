import { h, type Child, type Props, type Context } from "meowjsx";
import { type MaybeSignal } from "meowjsx/signal";
import { StatusDot, type WorkStatus } from "./status-dot";

export interface StatusProps extends Props {
  status?: MaybeSignal<WorkStatus>;
  state?: never;
  /** Supply visible, non-empty content, including when the Child is dynamic. */
  label: Exclude<Child, null | undefined | boolean>;
  size?: never;
  halo?: never;
  className?: Props["className"];
}

/** The state badge: a decorative dot and the state in a word or two, on a soft tint of the state's ink. Use as slot content; composed markers remain owned by WorkCard and Timeline. */
export function Status(
  { status = "unknown", label, className, children: _children, ...props }: StatusProps,
  context: Context<typeof Status>,
) {
  return (
    <span
      {...props}
      className={className}
      data-status={status}
      ref={[context.parts.root, props.ref]}
    >
      {<StatusDot status={status} />}
      {<span ref={[context.parts.label]}>{label}</span>}
    </span>
  );
}
Status.meta = { name: "status", parts: ["root", "label"] } as const;
