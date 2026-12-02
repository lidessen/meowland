import {
  composePartRef,
  createContext,
  useContext,
  type Child,
  type Props,
  type Context,
  h,
} from "meowjsx";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { derived, unwrap, type MaybeSignal, type ReadableSignal } from "meowjsx/signal";
import { listRowOptions } from "./list-row.options";

export { listRowOptions } from "./list-row.options";

export interface ListGroupProps extends Props {
  render?: (props: Props) => Child;
}

/** Rows that read as one set: a single rounded outline with hairlines between the rows. */
export function ListGroup(
  { render, ref, ...props }: ListGroupProps,
  context: Context<typeof ListGroup>,
) {
  const bindings: Props = {
    role: "list",
    ...props,
    ref: [composePartRef(context.parts.root), ref],
  };
  return render ? render(bindings) : <div {...bindings} />;
}
ListGroup.meta = { name: "list-group", parts: ["root"] } as const;

export interface ListRowState {
  readonly expanded: ReadableSignal<boolean>;
}

export interface ListRowProps extends Props, ThemedProps<typeof listRowOptions> {
  expanded?: MaybeSignal<boolean>;
  render?: (props: Props, state: ListRowState) => Child;
}

export interface ListRowPartProps extends Props {
  render?: (props: Props, state: ListRowState) => Child;
}

const rowScope = createContext<{
  parts: Context<typeof ListRow>["parts"];
  state: ListRowState;
} | null>(null);

/** A key/value or expandable detail row in a ListGroup, also usable alone as a summary. */
export function ListRow(
  { expanded = false, render, children, ref, ...props }: ListRowProps,
  context: Context<typeof ListRow>,
) {
  const state = { expanded: derived(() => Boolean(unwrap(expanded))) };
  const bindings: Props = {
    role: "listitem",
    ...props,
    "data-open": derived(() => (state.expanded.value ? "" : undefined)),
    "data-closed": derived(() => (state.expanded.value ? undefined : "")),
    ref: [composePartRef(context.parts.root), ref],
    children: (
      <rowScope.Provider value={{ parts: context.parts, state }}>{children}</rowScope.Provider>
    ),
  };
  return render ? render(bindings, state) : <div {...bindings} />;
}
ListRow.meta = {
  name: "list-row",
  parts: [
    "root",
    "line",
    "copy",
    "heading",
    "title",
    "tags",
    "description",
    "status",
    "actions",
    "panel",
  ],
  style: defineStyleProps(listRowOptions, { defaults: { tone: "neutral" } }),
} as const;

type RowPart = Exclude<keyof Context<typeof ListRow>["parts"], "root">;
function renderRowPart(part: RowPart, tag: string, { render, ref, ...props }: ListRowPartProps) {
  const scope = useContext(rowScope);
  if (!scope) throw new Error("ListRow parts require a ListRow");
  const bindings: Props = {
    ...props,
    ...(part === "panel" ? { hidden: derived(() => !scope.state.expanded.value) } : {}),
    ref: [composePartRef(scope.parts[part]), ref],
  };
  return render ? render(bindings, scope.state) : h(tag, bindings);
}

export function ListRowLine(props: ListRowPartProps) {
  return renderRowPart("line", "div", props);
}
export function ListRowCopy(props: ListRowPartProps) {
  return renderRowPart("copy", "span", props);
}
export function ListRowHeading(props: ListRowPartProps) {
  return renderRowPart("heading", "span", props);
}
export function ListRowTitle(props: ListRowPartProps) {
  return renderRowPart("title", "strong", props);
}
export function ListRowTags(props: ListRowPartProps) {
  return renderRowPart("tags", "span", props);
}
export function ListRowDescription(props: ListRowPartProps) {
  return renderRowPart("description", "span", props);
}
export function ListRowStatus(props: ListRowPartProps) {
  return renderRowPart("status", "span", props);
}
export function ListRowActions(props: ListRowPartProps) {
  return renderRowPart("actions", "span", props);
}
export function ListRowPanel(props: ListRowPartProps) {
  return renderRowPart("panel", "div", props);
}
