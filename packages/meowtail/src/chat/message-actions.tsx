import { h, type Context, type Props } from "meowjsx";

export interface MessageActionsProps extends Props {
  className?: Props["className"];
}

/** The row of actions under a message, such as copy or retry. */
export function MessageActions(
  { children, className, ref, ...props }: MessageActionsProps,
  context: Context<typeof MessageActions>,
) {
  return (
    <div {...props} className={className} ref={[context.parts.root, ref]}>
      {children}
    </div>
  );
}

MessageActions.meta = {
  name: "message-actions",
  parts: ["root"],
} as const;
