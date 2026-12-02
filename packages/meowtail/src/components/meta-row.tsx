import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Context,
  type Props,
} from "meowjsx";
import { derived, mapSignal, unwrap, type MaybeSignal, type ReadableSignal } from "meowjsx/signal";
import { metaRowOptions, metaRowProgressOptions } from "./meta-row.options";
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
interface MetaRowScope {
  parts: Context<typeof MetaRow>["parts"];
  labels: MaybeSignal<MetaRowLabels> | undefined;
}
const metaRowContext = createContext<MetaRowScope | null>(null);
function useScope() {
  const scope = useContext(metaRowContext);
  if (!scope) throw new Error("MetaRow parts require a MetaRow");
  return scope;
}
function useParts() {
  return useScope().parts;
}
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
      <metaRowContext.Provider value={{ parts: context.parts, labels }}>
        {children}
      </metaRowContext.Provider>
    ),
  };
  return render ? render(bindings) : <div {...bindings} />;
}
MetaRow.meta = {
  name: "meta-row",
  parts: ["root", "item", "icon", "label", "separator"],
  style: defineStyleProps(metaRowOptions, { defaults: { align: "start" } }),
} as const;
export function MetaRowItem({ children, render, ref, ...props }: MetaRowPartProps) {
  const parts = useParts();
  const bindings: Props = {
    ...props,
    ref: [composePartRef(parts.item), ref],
    children: [separator(parts), children],
  };
  return render ? render(bindings) : <span {...bindings} />;
}
export function MetaRowIcon({ render, ref, ...props }: MetaRowPartProps) {
  const parts = useParts();
  const bindings: Props = {
    ...props,
    "aria-hidden": "true",
    ref: [composePartRef(parts.icon), ref],
  };
  return render ? render(bindings) : <span {...bindings} />;
}
export function MetaRowLabel({ render, ref, ...props }: MetaRowPartProps) {
  const parts = useParts();
  const bindings: Props = { ...props, ref: [composePartRef(parts.label), ref] };
  return render ? render(bindings) : <span {...bindings} />;
}
/** Shows only an explicit finite percentage; out-of-range values clamp to 0–100. */
export function MetaRowProgress(
  { value, render, ref, tone: _tone, ...props }: MetaRowProgressProps,
  context: Context<typeof MetaRowProgress>,
) {
  const { parts, labels } = useScope();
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
      return render ? render(bindings, state) : <span {...bindings} />;
    },
  );
}
MetaRowProgress.meta = {
  name: "meta-row-progress",
  parts: ["root"],
  style: defineStyleProps(metaRowProgressOptions, { defaults: { tone: "neutral" } }),
} as const;
