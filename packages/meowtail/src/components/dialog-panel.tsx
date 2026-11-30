import { composePartRef, h, type Child, type Props, type Context } from "meowjsx";
import { PageFrame } from "./page-frame";

export interface DialogPanelProps extends Props {
  as?: never;
  render?: (props: Props) => Child;
  header?: Child;
  className?: Props["className"];
}

/** The body of a dialog, with an optional header that stays in place while the body scrolls. */
export function DialogPanel(
  { as: _as, render, header, children, ref, ...props }: DialogPanelProps,
  context: Context<typeof DialogPanel>,
) {
  const bindings: Props = {
    ...props,
    ref: [composePartRef(context.parts.root), ref],
    children: h(PageFrame, { variant: "workspace", scrollOwner: "layout", header }, children),
  };
  return render ? render(bindings) : <div {...bindings} />;
}
DialogPanel.meta = { name: "dialog-panel", parts: ["root"] } as const;
