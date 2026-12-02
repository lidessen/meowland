import { h, type Props, type Context } from "meowjsx";
import { actionRowRef } from "../shared/action-row-fit";

export interface DialogFooterProps extends Props {
  className?: Props["className"];
}

/** The row of buttons that ends a dialog; it stacks whole when it does not fit, like ActionRow. */
export function DialogFooter(
  { children, className, ref, ...props }: DialogFooterProps,
  context: Context<typeof DialogFooter>,
) {
  return (
    <div {...props} className={className} ref={[context.parts.root, ref, actionRowRef()]}>
      {children}
    </div>
  );
}
DialogFooter.meta = { name: "dialog-footer", parts: ["root"] } as const;
