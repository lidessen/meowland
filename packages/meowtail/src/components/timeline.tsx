import { composePartRef, h, type Child, type Context, type Props } from "meowjsx";
import { derived, unwrap, type MaybeSignal, type ReadableSignal } from "meowjsx/signal";
import { createStatePartScope } from "../internal/part-scope";
import { StatusDot, type WorkStatus } from "./status-dot";
import { attachPartAttributes } from "../internal/part-attributes";

export interface TimelineProps extends Props {
  className?: Props["className"];
}
/** An ordered run of events that share one vertical line, newest or most active first. */
export function Timeline(
  { className, children, ref, ...props }: TimelineProps,
  context: Context<typeof Timeline>,
) {
  return (
    <ol {...props} className={className} ref={[context.parts.root, ref]}>
      {children}
    </ol>
  );
}
Timeline.meta = { name: "timeline", parts: ["root"] } as const;

export interface TimelineItemState {
  readonly status: ReadableSignal<WorkStatus>;
}
export interface TimelineItemPartProps extends Props {
  render?: (props: Props, state: TimelineItemState) => Child;
}
export interface TimelineItemProps extends TimelineItemPartProps {
  status?: MaybeSignal<WorkStatus>;
  state?: never;
  title?: never;
  statusText?: never;
  description?: never;
  actions?: never;
}
const timelineItemScope = createStatePartScope<{
  parts: Context<typeof TimelineItem>["parts"];
  state: TimelineItemState;
}>("TimelineItem");
/** One event on a Timeline: a marker, a title, its state and optional details. */
export function TimelineItem(
  { status = "unknown", render, children, ref, ...props }: TimelineItemProps,
  context: Context<typeof TimelineItem>,
) {
  const state: TimelineItemState = { status: derived(() => unwrap(status)) };
  const bindings: Props = {
    ...props,
    "data-status": state.status,
    ref: [composePartRef(context.parts.root), ref],
    children: (
      <timelineItemScope.Provider value={{ parts: context.parts, state }}>
        {children}
      </timelineItemScope.Provider>
    ),
  };
  attachPartAttributes(bindings);
  return render ? render(bindings, state) : <li {...bindings} />;
}
TimelineItem.meta = {
  name: "timeline-item",
  parts: ["root", "marker", "content", "head", "title", "state", "description", "actions"],
} as const;

export function TimelineItemMarker({ children, ...props }: TimelineItemPartProps) {
  const scope = timelineItemScope.use();
  return timelineItemScope.part("marker", "span", {
    ...props,
    "aria-hidden": "true",
    children: children ?? (
      <StatusDot
        status={scope.state.status}
        size={10}
        halo={derived(() => scope.state.status.value === "running")}
      />
    ),
  });
}
export function TimelineItemContent(props: TimelineItemPartProps) {
  return timelineItemScope.part("content", "div", props);
}
export function TimelineItemHead(props: TimelineItemPartProps) {
  return timelineItemScope.part("head", "div", props);
}
export function TimelineItemTitle(props: TimelineItemPartProps) {
  return timelineItemScope.part("title", "strong", props);
}
export function TimelineItemStatus(props: TimelineItemPartProps) {
  return timelineItemScope.part("state", "span", props);
}
export function TimelineItemDescription(props: TimelineItemPartProps) {
  return timelineItemScope.part("description", "p", props);
}
export function TimelineItemActions(props: TimelineItemPartProps) {
  return timelineItemScope.part("actions", "div", props);
}
