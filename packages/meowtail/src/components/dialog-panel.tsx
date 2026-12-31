import { composePartRef, h, type Child, type Props, type Context } from "meowjsx";
import { PageFrame } from "./page-frame";
import { HostContext, hostEdgeSignal, type HostEdge } from "../shared/host-context";
import type { MaybeSignal } from "meowjsx/signal";
import { attachPartAttributes } from "../internal/part-attributes";

export interface DialogPanelProps extends Props {
  as?: never;
  render?: (props: Props) => Child;
  header?: never;
  /** Live edge contract for tables, groups and terminals in the panel body. */
  edge?: MaybeSignal<HostEdge>;
  className?: Props["className"];
}

/**
 * The body of a dialog. Its children are those of a `PageFrame`: put a `PageFrameHeader` among
 * them for a header that stays in place while the body scrolls.
 */
export function DialogPanel(
  { render, children, edge = "contained", ref, ...props }: DialogPanelProps,
  context: Context<typeof DialogPanel>,
) {
  const bindings: Props = {
    ...props,
    ref: [composePartRef(context.parts.root), ref],
    children: (
      <HostContext.Provider value={hostEdgeSignal(edge)}>
        {h(PageFrame, { variant: "workspace", scrollOwner: "layout" }, children)}
      </HostContext.Provider>
    ),
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <div {...bindings} />;
}
DialogPanel.meta = { name: "dialog-panel", parts: ["root"] } as const;
