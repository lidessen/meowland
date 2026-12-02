import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Props,
  type Context,
} from "meowjsx";
import { type MaybeSignal } from "meowjsx/signal";
import { Icon } from "../icons/icon";
import { takeParts } from "../internal/part-scope";

export interface CollapsibleProps extends Props {
  summary?: never;
  summaryClassName?: never;
  open?: MaybeSignal<boolean>;
  onToggle?: (event: Event) => void;
  className?: Props["className"];
  contentClassName?: Props["className"];
}
export interface CollapsibleSummaryProps extends Props {
  render?: (props: Props) => Child;
}

const collapsibleParts = createContext<Context<typeof Collapsible>["parts"] | null>(null);

/**
 * A section the reader can expand and collapse. Native details owns expansion and keyboard
 * behavior, independently of the theme. Put a `CollapsibleSummary` among the children: the
 * disclosure lifts it out as the first child, as native details requires, and every other child
 * is the content.
 * @keyboard Enter, Space | Toggle the native disclosure when its summary has focus.
 */
export function Collapsible(
  { children, className, contentClassName, ref, ...props }: CollapsibleProps,
  context: Context<typeof Collapsible>,
) {
  const {
    parts: [summary],
    rest,
  } = takeParts(children, CollapsibleSummary);
  return (
    <details {...props} className={className} ref={[context.parts.root, ref]}>
      <collapsibleParts.Provider value={context.parts}>
        {summary.length ? summary : <CollapsibleSummary />}
      </collapsibleParts.Provider>
      <div className={contentClassName} ref={context.parts.content}>
        {rest}
      </div>
    </details>
  );
}
Collapsible.meta = { name: "collapsible", parts: ["root", "summary", "icon", "content"] } as const;

/** The always-visible line that toggles the disclosure, led by the expand chevron. */
export function CollapsibleSummary({ children, render, ref, ...props }: CollapsibleSummaryProps) {
  const parts = useContext(collapsibleParts);
  if (!parts) throw new Error("CollapsibleSummary must be a direct child of Collapsible");
  const bindings: Props = {
    ...props,
    ref: [composePartRef(parts.summary), ref],
    children: [
      <span aria-hidden="true" ref={parts.icon}>
        <Icon name="chevron-right" />
      </span>,
      children,
    ],
  };
  return render ? render(bindings) : <summary {...bindings} />;
}
