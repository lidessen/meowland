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
import { Icon } from "../icons/icon";
import { StatusDot, type WorkStatus } from "./status-dot";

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

const workCardScope = createContext<{
  parts: Context<typeof WorkCard>["parts"];
  state: WorkCardState;
  labels: MaybeSignal<WorkCardLabels> | undefined;
} | null>(null);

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
  return render ? render(bindings, state) : <button type="button" {...bindings} />;
}
WorkCard.meta = {
  name: "work-card",
  parts: ["root", "icon", "copy", "title", "status", "statusText", "detail", "action"],
} as const;

function workCardPart(
  name: keyof Context<typeof WorkCard>["parts"],
  { render, ref, ...props }: WorkCardPartProps,
  tag: "span" | "strong" = "span",
) {
  const scope = useContext(workCardScope);
  if (!scope) throw new Error("WorkCard parts require WorkCard");
  const bindings: Props = { ...props, ref: [composePartRef(scope.parts[name]), ref] };
  if (render) return render(bindings, scope.state);
  return tag === "strong" ? <strong {...bindings} /> : <span {...bindings} />;
}

export function WorkCardIcon({ children, ...props }: WorkCardPartProps) {
  return workCardPart("icon", {
    "aria-hidden": "true",
    ...props,
    children: children ?? <Icon name="file-text" />,
  });
}
export function WorkCardCopy(props: WorkCardPartProps) {
  return workCardPart("copy", props);
}
export function WorkCardTitle(props: WorkCardPartProps) {
  return workCardPart("title", props, "strong");
}
export function WorkCardStatus({ children, ...props }: WorkCardPartProps) {
  const scope = useContext(workCardScope);
  if (!scope) throw new Error("WorkCard parts require WorkCard");
  return workCardPart("status", {
    ...props,
    children: [<StatusDot status={scope.state.status} size={6} />, children],
  });
}
export function WorkCardStatusLabel(props: WorkCardPartProps) {
  return workCardPart("statusText", { "data-work-card-status": "", ...props });
}
export function WorkCardDetail({ children, ...props }: WorkCardPartProps) {
  return workCardPart("detail", {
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
  const scope = useContext(workCardScope);
  return workCardPart("action", {
    ...props,
    children: [
      children ?? derived(() => unwrap(scope?.labels)?.action ?? "Details"),
      <Icon name="chevron-right" size={14} />,
    ],
  });
}
