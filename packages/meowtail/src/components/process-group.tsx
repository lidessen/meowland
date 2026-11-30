import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Props,
  type Context,
} from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";
import { Icon } from "../icons/icon";

export interface ProcessGroupProps extends Props {
  open?: MaybeSignal<boolean>;
  render?: (props: Props) => Child;
}

export interface ProcessGroupPartProps extends Props {
  render?: (props: Props) => Child;
}

const processScope = createContext<Context<typeof ProcessGroup>["parts"] | null>(null);
function useProcess() {
  const parts = useContext(processScope);
  if (!parts) throw new Error("ProcessGroup parts require a ProcessGroup");
  return parts;
}

/** Collapsible record of what the assistant did; native details owns expansion and keyboard. */
export function ProcessGroup(
  { open, render, children, ref, ...props }: ProcessGroupProps,
  context: Context<typeof ProcessGroup>,
) {
  const bindings: Props = {
    ...props,
    open: open === undefined ? undefined : derived(() => unwrap(open)),
    ref: [composePartRef(context.parts.root), ref],
    children: <processScope.Provider value={context.parts}>{children}</processScope.Provider>,
  };
  return render ? render(bindings) : <details {...bindings} />;
}
ProcessGroup.meta = {
  name: "process-group",
  parts: ["root", "summary", "chevron", "title", "status", "trailing", "body"],
} as const;

export function ProcessGroupSummary({ render, ref, children, ...props }: ProcessGroupPartProps) {
  const parts = useProcess();
  const bindings: Props = {
    ...props,
    ref: [composePartRef(parts.summary), ref],
    children: [
      <span aria-hidden="true" ref={parts.chevron}>
        <Icon name="chevron-right" />
      </span>,
      children,
    ],
  };
  return render ? render(bindings) : <summary {...bindings} />;
}

type ProcessPart = "title" | "status" | "trailing" | "body";
function renderProcessPart(
  part: ProcessPart,
  tag: string,
  { render, ref, ...props }: ProcessGroupPartProps,
) {
  const parts = useProcess();
  const bindings: Props = {
    ...(part === "trailing" ? { "aria-hidden": "true" } : {}),
    ...props,
    ref: [composePartRef(parts[part]), ref],
  };
  return render ? render(bindings) : h(tag, bindings);
}

export function ProcessGroupTitle(props: ProcessGroupPartProps) {
  return renderProcessPart("title", "strong", props);
}
export function ProcessGroupStatus(props: ProcessGroupPartProps) {
  return renderProcessPart("status", "span", props);
}
export function ProcessGroupTrailing(props: ProcessGroupPartProps) {
  return renderProcessPart("trailing", "span", props);
}
export function ProcessGroupBody(props: ProcessGroupPartProps) {
  return renderProcessPart("body", "div", props);
}
