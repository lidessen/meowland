import { composePartRef, h, type Child, type Props, type Context } from "meowjsx";
import { PageFrame } from "./page-frame";

export interface DialogPanelProps extends Props {
  as?: never;
  render?: (props: Props) => Child;
  header?: never;
  className?: Props["className"];
}

/**
 * The body of a dialog. Its children are those of a `PageFrame`: put a `PageFrameHeader` among
 * them for a header that stays in place while the body scrolls.
 */
export function DialogPanel(
  { render, children, ref, ...props }: DialogPanelProps,
  context: Context<typeof DialogPanel>,
) {
  const bindings: Props = {
    ...props,
    ref: [composePartRef(context.parts.root), ref],
    children: h(PageFrame, { variant: "workspace", scrollOwner: "layout" }, children),
  };
  return render ? render(bindings) : <div {...bindings} />;
}
DialogPanel.meta = { name: "dialog-panel", parts: ["root"] } as const;
