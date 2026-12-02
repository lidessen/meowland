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

export interface DisclosureProps extends Props {
  summary?: never;
  summaryClassName?: never;
  open?: MaybeSignal<boolean>;
  onToggle?: (event: Event) => void;
  className?: Props["className"];
  contentClassName?: Props["className"];
}
export interface DisclosureSummaryProps extends Props {
  render?: (props: Props) => Child;
}

const disclosureParts = createContext<Context<typeof Disclosure>["parts"] | null>(null);

/**
 * A section the reader can expand and collapse. Native details owns expansion and keyboard
 * behavior, independently of the theme. Put a `DisclosureSummary` among the children: the
 * disclosure lifts it out as the first child, as native details requires, and every other child
 * is the content.
 * @keyboard Enter, Space | Toggle the native disclosure when its summary has focus.
 */
export function Disclosure(
  { children, className, contentClassName, ref, ...props }: DisclosureProps,
  context: Context<typeof Disclosure>,
) {
  const {
    parts: [summary],
    rest,
  } = takeParts(children, DisclosureSummary);
  return (
    <details {...props} className={className} ref={[context.parts.root, ref]}>
      <disclosureParts.Provider value={context.parts}>
        {summary.length ? summary : <DisclosureSummary />}
      </disclosureParts.Provider>
      <div className={contentClassName} ref={context.parts.content}>
        {rest}
      </div>
    </details>
  );
}
Disclosure.meta = { name: "disclosure", parts: ["root", "summary", "icon", "content"] } as const;

/** The always-visible line that toggles the disclosure, led by the expand chevron. */
export function DisclosureSummary({ children, render, ref, ...props }: DisclosureSummaryProps) {
  const parts = useContext(disclosureParts);
  if (!parts) throw new Error("DisclosureSummary must be a direct child of Disclosure");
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
