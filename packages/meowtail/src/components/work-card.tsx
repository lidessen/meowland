import { composePartRef, h, type Child, type Context, type Props } from "meowjsx";
import { derived, unwrap, type MaybeSignal, type ReadableSignal } from "meowjsx/signal";
import { createStatePartScope } from "../internal/part-scope";
import { ChevronRightIcon, FileTextIcon } from "../internal/chrome-icons";
import { StatusDot, type WorkStatus } from "./status-dot";
import { attachPartAttributes } from "../internal/part-attributes";

export interface WorkCardState {
  readonly status: ReadableSignal<WorkStatus>;
}

export interface WorkCardPartProps extends Props {
  render?: (props: Props, state: WorkCardState) => Child;
}

export interface WorkCardLabels {
  /** The text of a `WorkCardAction` with no children. Defaults to "Details". */
  action?: string;
}

export interface WorkCardProps extends WorkCardPartProps {
  /** Live built-in copy for the card's parts. */
  labels?: MaybeSignal<WorkCardLabels>;
  /** The host's work fact; the status label remains explicit. */
  status?: MaybeSignal<WorkStatus>;
  state?: never;
  title?: never;
  statusText?: never;
  detail?: never;
  icon?: never;
  action?: never;
}

const workCardScope = createStatePartScope<{
  parts: Context<typeof WorkCard>["parts"];
  state: WorkCardState;
  labels: MaybeSignal<WorkCardLabels> | undefined;
}>("WorkCard");

/** A work reference inside a conversation, exposed as one control. */
export function WorkCard(
  { status = "unknown", labels, render, children, ref, ...props }: WorkCardProps,
  context: Context<typeof WorkCard>,
) {
  const state: WorkCardState = { status: derived(() => unwrap(status)) };
  const bindings: Props = {
    ...props,
    "data-status": state.status,
    ref: [composePartRef(context.parts.root), ref],
    children: (
      <workCardScope.Provider value={{ parts: context.parts, state, labels }}>
        {children}
      </workCardScope.Provider>
    ),
  };
  attachPartAttributes(bindings);
  return render ? render(bindings, state) : <button type="button" {...bindings} />;
}
WorkCard.meta = {
  name: "work-card",
  parts: ["root", "icon", "copy", "title", "status", "statusText", "detail", "action"],
} as const;

export function WorkCardIcon({ children, ...props }: WorkCardPartProps) {
  return workCardScope.part("icon", "span", {
    "aria-hidden": "true",
    ...props,
    children: children ?? <FileTextIcon />,
  });
}
export function WorkCardCopy(props: WorkCardPartProps) {
  return workCardScope.part("copy", "span", props);
}
export function WorkCardTitle(props: WorkCardPartProps) {
  return workCardScope.part("title", "strong", props);
}
export function WorkCardStatus({ children, ...props }: WorkCardPartProps) {
  const scope = workCardScope.use();
  return workCardScope.part("status", "span", {
    ...props,
    children: [<StatusDot status={scope.state.status} size={6} />, children],
  });
}
export function WorkCardStatusLabel(props: WorkCardPartProps) {
  return workCardScope.part("statusText", "span", { "data-work-card-status": "", ...props });
}
export function WorkCardDetail({ children, ...props }: WorkCardPartProps) {
  return workCardScope.part("detail", "span", {
    ...props,
    hidden:
      props.hidden ??
      derived(() => {
        const value = unwrap(children);
        return value === undefined || value === null || value === false || value === "";
      }),
    children,
  });
}
/** The visual affordance is part of the card control, not a separate action. */
export function WorkCardAction({ children, ...props }: WorkCardPartProps) {
  const scope = workCardScope.use();
  return workCardScope.part("action", "span", {
    ...props,
    children: [
      children ?? derived(() => unwrap(scope.labels)?.action ?? "Details"),
      <ChevronRightIcon size={14} />,
    ],
  });
}
