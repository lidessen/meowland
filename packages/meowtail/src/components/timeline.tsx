import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Context,
  type Props,
} from "meowjsx";
import { derived, unwrap, type MaybeSignal, type ReadableSignal } from "meowjsx/signal";
import { StatusDot, type WorkStatus } from "./status-dot";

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
const timelineItemScope = createContext<{
  parts: Context<typeof TimelineItem>["parts"];
  state: TimelineItemState;
} | null>(null);
/** One event on a Timeline: a marker, a title, its state and optional details. */
export function TimelineItem(
  {
    status = "unknown",
    title: _title,
    statusText: _statusText,
    description: _description,
    actions: _actions,
    state: _state,
    render,
    children,
    ref,
    ...props
  }: TimelineItemProps,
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
  return render ? render(bindings, state) : <li {...bindings} />;
}
TimelineItem.meta = {
  name: "timeline-item",
  parts: ["root", "marker", "content", "head", "title", "state", "description", "actions"],
} as const;

function timelinePart(
  name: keyof Context<typeof TimelineItem>["parts"],
  { render, ref, ...props }: TimelineItemPartProps,
  Tag: "span" | "div" | "strong" | "p" = "div",
) {
  const scope = useContext(timelineItemScope);
  if (!scope) throw new Error("TimelineItem parts require TimelineItem");
  const bindings: Props = { ...props, ref: [composePartRef(scope.parts[name]), ref] };
  return render ? render(bindings, scope.state) : <Tag {...bindings} />;
}
export function TimelineItemMarker({ children, ...props }: TimelineItemPartProps) {
  const scope = useContext(timelineItemScope);
  if (!scope) throw new Error("TimelineItem parts require TimelineItem");
  return timelinePart(
    "marker",
    {
      ...props,
      "aria-hidden": "true",
      children: children ?? (
        <StatusDot
          status={scope.state.status}
          size={10}
          halo={derived(() => scope.state.status.value === "running")}
        />
      ),
    },
    "span",
  );
}
export function TimelineItemContent(props: TimelineItemPartProps) {
  return timelinePart("content", props);
}
export function TimelineItemHead(props: TimelineItemPartProps) {
  return timelinePart("head", props);
}
export function TimelineItemTitle(props: TimelineItemPartProps) {
  return timelinePart("title", props, "strong");
}
export function TimelineItemStatus(props: TimelineItemPartProps) {
  return timelinePart("state", props, "span");
}
export function TimelineItemDescription(props: TimelineItemPartProps) {
  return timelinePart("description", props, "p");
}
export function TimelineItemActions(props: TimelineItemPartProps) {
  return timelinePart("actions", props);
}
