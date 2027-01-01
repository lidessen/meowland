import { composePartRef, h, type Child, type Props, type Context } from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";
import { ChevronRightIcon } from "../internal/chrome-icons";
import { createPartScope } from "../internal/part-scope";
import { attachPartAttributes } from "../internal/part-attributes";

export interface ProcessGroupProps extends Props {
  open?: MaybeSignal<boolean>;
  render?: (props: Props) => Child;
}

export interface ProcessGroupPartProps extends Props {
  render?: (props: Props) => Child;
}

const processScope = createPartScope<Context<typeof ProcessGroup>["parts"]>("ProcessGroup");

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
  attachPartAttributes(bindings);
  return render ? render(bindings) : <details {...bindings} />;
}
ProcessGroup.meta = {
  name: "process-group",
  parts: ["root", "summary", "chevron", "title", "status", "trailing", "body"],
} as const;

export function ProcessGroupSummary({ render, ref, children, ...props }: ProcessGroupPartProps) {
  const parts = processScope.use();
  return processScope.part("summary", "summary", {
    ...props,
    render,
    ref,
    children: [
      <span aria-hidden="true" ref={parts.chevron}>
        <ChevronRightIcon />
      </span>,
      children,
    ],
  });
}

export function ProcessGroupTitle(props: ProcessGroupPartProps) {
  return processScope.part("title", "strong", props);
}
export function ProcessGroupStatus(props: ProcessGroupPartProps) {
  return processScope.part("status", "span", props);
}
export function ProcessGroupTrailing(props: ProcessGroupPartProps) {
  return processScope.part("trailing", "span", { ...props, "aria-hidden": "true" });
}
export function ProcessGroupBody(props: ProcessGroupPartProps) {
  return processScope.part("body", "div", props);
}
