import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { composePartRef, h, type Child, type Context, type Props } from "meowjsx";
import { derived, mapSignal, unwrap, type MaybeSignal, type ReadableSignal } from "meowjsx/signal";
import { createStatePartScope } from "../internal/part-scope";
import { metaRowOptions, metaRowProgressOptions } from "./meta-row.options";
import { attachPartAttributes } from "../internal/part-attributes";
export { metaRowOptions, metaRowProgressOptions } from "./meta-row.options";

export interface MetaRowLabels {
  /** The accessible name of a `MetaRowProgress` without its own `aria-label`. Defaults to "Progress". */
  progress?: string;
}
export interface MetaRowProps extends Props, ThemedProps<typeof metaRowOptions> {
  /** Live built-in copy for the row's parts. */
  labels?: MaybeSignal<MetaRowLabels>;
  items?: never;
  progress?: never;
  progressLabel?: never;
  progressTone?: never;
  render?: (props: Props) => Child;
}
export interface MetaRowPartProps extends Props {
  render?: (props: Props) => Child;
}
export interface MetaRowProgressState {
  readonly value: ReadableSignal<number | undefined>;
}
export interface MetaRowProgressProps extends Props, ThemedProps<typeof metaRowProgressOptions> {
  value?: MaybeSignal<number | undefined>;
  render?: (props: Props, state: MetaRowProgressState) => Child;
}
const metaRowScope = createStatePartScope<{
  parts: Context<typeof MetaRow>["parts"];
  state: MaybeSignal<MetaRowLabels> | undefined;
}>("MetaRow");
function separator(parts: Context<typeof MetaRow>["parts"]) {
  return <span aria-hidden="true" ref={parts.separator} />;
}
/** A wrapping line of host-supplied facts and optional progress. */
export function MetaRow(
  { children, labels, render, ref, align: _align, ...props }: MetaRowProps,
  context: Context<typeof MetaRow>,
) {
  const bindings: Props = {
    ...props,
    ref: [composePartRef(context.parts.root), ref],
    children: (
      <metaRowScope.Provider value={{ parts: context.parts, state: labels }}>
        {children}
      </metaRowScope.Provider>
    ),
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <div {...bindings} />;
}
MetaRow.meta = {
  name: "meta-row",
  parts: ["root", "item", "icon", "label", "separator"],
  style: defineStyleProps(metaRowOptions, { defaults: { align: "start" } }),
} as const;
export function MetaRowItem({ children, ...props }: MetaRowPartProps) {
  const scope = metaRowScope.use();
  return metaRowScope.part("item", "span", {
    ...props,
    children: [separator(scope.parts), children],
  });
}
export function MetaRowIcon(props: MetaRowPartProps) {
  return metaRowScope.part("icon", "span", { ...props, "aria-hidden": "true" });
}
export function MetaRowLabel(props: MetaRowPartProps) {
  return metaRowScope.part("label", "span", props);
}
/** Shows only an explicit finite percentage; out-of-range values clamp to 0–100. */
export function MetaRowProgress(
  { value, render, ref, tone: _tone, ...props }: MetaRowProgressProps,
  context: Context<typeof MetaRowProgress>,
) {
  const { parts, state: labels } = metaRowScope.use();
  const percent = derived(() => {
    const next = unwrap(value);
    return next === undefined || !Number.isFinite(next)
      ? undefined
      : Math.max(0, Math.min(100, Math.round(next)));
  });
  const state = { value: percent };
  return mapSignal(
    derived(() => percent.value !== undefined),
    (present) => {
      if (!present) return null;
      const bindings: Props = {
        ...props,
        role: "progressbar",
        "aria-label": props["aria-label"] ?? derived(() => unwrap(labels)?.progress ?? "Progress"),
        "aria-valuemin": 0,
        "aria-valuemax": 100,
        "aria-valuenow": percent,
        style: derived(() => {
          const supplied = unwrap(props.style);
          return typeof supplied === "string"
            ? `${supplied};--meta-progress:${percent.value}%`
            : {
                ...(typeof supplied === "object" ? supplied : null),
                "--meta-progress": `${percent.value}%`,
              };
        }),
        ref: [composePartRef(context.parts.root), ref],
        children: [
          separator(parts),
          <span aria-hidden="true">{derived(() => `${percent.value}%`)}</span>,
        ],
      };
      attachPartAttributes(bindings);
      return render ? render(bindings, state) : <span {...bindings} />;
    },
  );
}
MetaRowProgress.meta = {
  name: "meta-row-progress",
  parts: ["root"],
  style: defineStyleProps(metaRowProgressOptions, { defaults: { tone: "neutral" } }),
} as const;
