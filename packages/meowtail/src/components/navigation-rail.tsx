import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Context,
  type Props,
} from "meowjsx";
import {
  derived,
  isSignal,
  signal,
  unwrap,
  type MaybeSignal,
  type ReadableSignal,
} from "meowjsx/signal";
import { deferStaticAttribute } from "meowjsx/web";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { navigationRailItemMetaOptions } from "./navigation-rail-item-meta.options";

export { navigationRailItemMetaOptions } from "./navigation-rail-item-meta.options";
import { development, takeParts } from "../internal/part-scope";
import { elementId } from "../shared/element-id";

/** Set around the indicators `NavigationRailItem` lifted, so a wrapped one can be reported. */
const indicatorRegion = createContext(false);

export interface NavigationRailState {
  readonly expanded: ReadableSignal<boolean>;
  readonly open: ReadableSignal<boolean>;
}
export interface NavigationRailItemState {
  readonly current: ReadableSignal<boolean>;
}
type PartRender<State = Record<string, never>> = (bindings: Props, state: State) => Child;
export interface NavigationRailProps extends Props {
  /** Pins the drawer open; changes to a Signal remain live. */
  expanded?: MaybeSignal<boolean>;
  render?: PartRender<NavigationRailState>;
  as?: never;
  href?: never;
  label?: never;
}
export interface NavigationRailPartProps extends Props {
  render?: PartRender;
  as?: never;
  href?: never;
}
export interface NavigationRailItemProps extends Props {
  /** Current page or location, not a selection in a collection. */
  current?: MaybeSignal<boolean>;
  /** An attention marker shown in the compact rail. */
  dot?: MaybeSignal<"warning" | "accent" | undefined>;
  indicator?: never;
  render?: PartRender<NavigationRailItemState>;
  as?: never;
  href?: never;
  label?: never;
  selected?: never;
}
export interface NavigationRailDrawerProps extends Props {
  render?: PartRender<NavigationRailState>;
  as?: never;
  href?: never;
}
export interface NavigationRailItemMetaProps
  extends NavigationRailPartProps, ThemedProps<typeof navigationRailItemMetaOptions> {}
export interface NavigationRailSectionLabelProps extends NavigationRailPartProps {
  id?: MaybeSignal<string | undefined>;
}
interface SectionScope {
  defaultId: string;
  labelId: ReturnType<typeof signal<MaybeSignal<string> | undefined>>;
  labelOwner?: object;
}
interface RailScope extends NavigationRailState {
  readonly focusHeld: ReadableSignal<boolean>;
}
const railContext = createContext<RailScope | undefined>(undefined);
const sectionContext = createContext<SectionScope | undefined>(undefined);
function useRail() {
  const scope = useContext(railContext);
  if (!scope) throw new Error("NavigationRailDrawer must be inside NavigationRail");
  return scope;
}
function useSection() {
  const scope = useContext(sectionContext);
  if (!scope) throw new Error("NavigationRailSectionLabel must be inside NavigationRailSection");
  return scope;
}

/** A fixed-width application navigation rail whose drawer expands over adjacent content. */
export function NavigationRail(
  { expanded = false, render, children, ref, ...props }: NavigationRailProps,
  context: Context<typeof NavigationRail>,
) {
  const focusHeld = signal(false);
  const hovered = signal(false);
  const state: RailScope = {
    expanded: derived(() => Boolean(unwrap(expanded))),
    open: derived(() => Boolean(unwrap(expanded)) || focusHeld.value || hovered.value),
    focusHeld,
  };
  let element: HTMLElement | undefined;
  let frame: number | undefined;
  const bindings: Props = {
    ...props,
    onPointerEnter(event: PointerEvent) {
      if (typeof props.onPointerEnter === "function") props.onPointerEnter(event);
      if (event.pointerType !== "touch") hovered.value = true;
    },
    onPointerLeave(event: PointerEvent) {
      if (typeof props.onPointerLeave === "function") props.onPointerLeave(event);
      hovered.value = false;
    },
    onFocusIn(event: FocusEvent) {
      if (typeof props.onFocusIn === "function") props.onFocusIn(event);
      const target = event.target as Element | null;
      if (target?.matches(":focus-visible")) focusHeld.value = true;
    },
    onFocusOut(event: FocusEvent) {
      if (typeof props.onFocusOut === "function") props.onFocusOut(event);
      const view = element?.ownerDocument.defaultView;
      if (!view) return;
      if (frame !== undefined) view.cancelAnimationFrame(frame);
      frame = view.requestAnimationFrame(() => {
        frame = undefined;
        if (element && !element.contains(element.ownerDocument.activeElement))
          focusHeld.value = false;
      });
    },
    ref: [
      composePartRef(context.parts.root),
      ref,
      (root: HTMLElement) => {
        element = root;
        return () => {
          if (frame !== undefined) root.ownerDocument.defaultView?.cancelAnimationFrame(frame);
          if (element === root) element = undefined;
        };
      },
    ],
    children: <railContext.Provider value={state}>{children}</railContext.Provider>,
  };
  return render ? render(bindings, state) : <nav {...bindings} />;
}
NavigationRail.meta = { name: "navigation-rail", parts: ["root"] } as const;

export function NavigationRailDrawer(
  { render, children, ref, ...props }: NavigationRailDrawerProps,
  context: Context<typeof NavigationRailDrawer>,
) {
  const state = useRail();
  const bindings: Props = {
    ...props,
    "data-open": derived(() => (state.open.value ? "" : undefined)),
    ref: [composePartRef(context.parts.root), ref],
    children,
  };
  return render ? render(bindings, state) : <div {...bindings} />;
}
NavigationRailDrawer.meta = { name: "navigation-rail-drawer", parts: ["root"] } as const;

export function NavigationRailBrand(
  { render, children, ref, ...props }: NavigationRailPartProps,
  context: Context<typeof NavigationRailBrand>,
) {
  const bindings: Props = { ...props, ref: [composePartRef(context.parts.root), ref], children };
  return render ? render(bindings, {}) : <div {...bindings} />;
}
NavigationRailBrand.meta = { name: "navigation-rail-brand", parts: ["root"] } as const;
export function NavigationRailItems(
  { render, children, ref, ...props }: NavigationRailPartProps,
  context: Context<typeof NavigationRailItems>,
) {
  const bindings: Props = { ...props, ref: [composePartRef(context.parts.root), ref], children };
  return render ? render(bindings, {}) : <div {...bindings} />;
}
NavigationRailItems.meta = { name: "navigation-rail-items", parts: ["root"] } as const;
export function NavigationRailFooter(
  { render, children, ref, ...props }: NavigationRailPartProps,
  context: Context<typeof NavigationRailFooter>,
) {
  const bindings: Props = { ...props, ref: [composePartRef(context.parts.root), ref], children };
  return render ? render(bindings, {}) : <div {...bindings} />;
}
NavigationRailFooter.meta = { name: "navigation-rail-footer", parts: ["root"] } as const;

/** A native button by default. Use render to supply a link or router element. */
export function NavigationRailItem(
  { current = false, dot, render, children, ref, ...props }: NavigationRailItemProps,
  context: Context<typeof NavigationRailItem>,
) {
  // An author's own indicator part replaces the default one and is lifted after the content.
  const {
    parts: [indicator],
    rest,
  } = takeParts(children, NavigationRailItemIndicator);
  const state: NavigationRailItemState = { current: derived(() => Boolean(unwrap(current))) };
  const bindings: Props = {
    ...props,
    "aria-current":
      props["aria-current"] ?? derived(() => (state.current.value ? "page" : undefined)),
    "data-current": derived(() => (state.current.value ? "" : undefined)),
    "data-dot": dot,
    ref: [composePartRef(context.parts.root), ref],
    children: [
      rest,
      indicator.length ? (
        <indicatorRegion.Provider value={true}>{indicator}</indicatorRegion.Provider>
      ) : (
        <indicatorRegion.Provider value={true}>
          <NavigationRailItemIndicator />
        </indicatorRegion.Provider>
      ),
    ],
  };
  return render ? render(bindings, state) : <button type="button" {...bindings} />;
}
NavigationRailItem.meta = { name: "navigation-rail-item", parts: ["root"] } as const;
export function NavigationRailItemIcon(
  { render, children, ref, ...props }: NavigationRailPartProps,
  context: Context<typeof NavigationRailItemIcon>,
) {
  const bindings: Props = {
    "aria-hidden": "true",
    ...props,
    ref: [composePartRef(context.parts.root), ref],
    children,
  };
  return render ? render(bindings, {}) : <span {...bindings} />;
}
NavigationRailItemIcon.meta = { name: "navigation-rail-item-icon", parts: ["root"] } as const;
export function NavigationRailItemLabel(
  { render, children, ref, ...props }: NavigationRailPartProps,
  context: Context<typeof NavigationRailItemLabel>,
) {
  const bindings: Props = { ...props, ref: [composePartRef(context.parts.root), ref], children };
  return render ? render(bindings, {}) : <span {...bindings} />;
}
NavigationRailItemLabel.meta = { name: "navigation-rail-item-label", parts: ["root"] } as const;
export function NavigationRailItemMeta(
  { render, children, ref, ...props }: NavigationRailItemMetaProps,
  context: Context<typeof NavigationRailItemMeta>,
) {
  const bindings: Props = {
    ...props,
    ref: [composePartRef(context.parts.root), ref],
    children,
  };
  return render ? render(bindings, {}) : <span {...bindings} />;
}
NavigationRailItemMeta.meta = {
  name: "navigation-rail-item-meta",
  parts: ["root"],
  style: defineStyleProps(navigationRailItemMetaOptions, { defaults: { tone: "neutral" } }),
} as const;
export function NavigationRailItemIndicator(
  { render, children, ref, ...props }: NavigationRailPartProps,
  context: Context<typeof NavigationRailItemIndicator>,
) {
  const placed = useContext(indicatorRegion);
  if (!placed && development())
    throw new Error("NavigationRailItemIndicator must be a direct child of NavigationRailItem");
  const bindings: Props = {
    "aria-hidden": "true",
    ...props,
    ref: [composePartRef(context.parts.root), ref],
    children,
  };
  return render ? render(bindings, {}) : <span {...bindings} />;
}
NavigationRailItemIndicator.meta = {
  name: "navigation-rail-item-indicator",
  parts: ["root"],
} as const;

/** A group of related destinations, with a compact shortcut supplied by its author. */
export function NavigationRailSection(
  { render, children, ref, ...props }: NavigationRailPartProps,
  context: Context<typeof NavigationRailSection>,
) {
  const scope: SectionScope = {
    defaultId: elementId("navigation-rail-section"),
    labelId: signal<MaybeSignal<string> | undefined>(undefined),
  };
  const bindings: Props = {
    role: "group",
    ...props,
    "aria-labelledby":
      props["aria-labelledby"] ??
      deferStaticAttribute(
        derived(() => (unwrap(props["aria-label"]) ? undefined : unwrap(scope.labelId.value))),
      ),
    ref: [composePartRef(context.parts.root), ref],
    children: <sectionContext.Provider value={scope}>{children}</sectionContext.Provider>,
  };
  return render ? render(bindings, {}) : <div {...bindings} />;
}
NavigationRailSection.meta = { name: "navigation-rail-section", parts: ["root"] } as const;
export function NavigationRailSectionLabel(
  { render, children, ref, id: suppliedId, ...props }: NavigationRailSectionLabelProps,
  context: Context<typeof NavigationRailSectionLabel>,
) {
  const scope = useSection();
  const id = isSignal(suppliedId)
    ? derived(() => unwrap(suppliedId) ?? scope.defaultId)
    : (suppliedId ?? scope.defaultId);
  const owner = {};
  scope.labelOwner = owner;
  scope.labelId.value = id;
  const bindings: Props = {
    ...props,
    id,
    ref: [
      composePartRef(context.parts.root),
      ref,
      () => () => {
        if (scope.labelOwner === owner) {
          scope.labelOwner = undefined;
          scope.labelId.value = undefined;
        }
      },
    ],
    children,
  };
  return render ? render(bindings, {}) : <span {...bindings} />;
}
NavigationRailSectionLabel.meta = {
  name: "navigation-rail-section-label",
  parts: ["root"],
} as const;
export function NavigationRailSectionShortcut(
  { render, children, ref, ...props }: NavigationRailPartProps,
  context: Context<typeof NavigationRailSectionShortcut>,
) {
  const bindings: Props = { ...props, ref: [composePartRef(context.parts.root), ref], children };
  return render ? render(bindings, {}) : <span {...bindings} />;
}
NavigationRailSectionShortcut.meta = {
  name: "navigation-rail-section-shortcut",
  parts: ["root"],
} as const;
export function NavigationRailSectionItems(
  { render, children, ref, ...props }: NavigationRailPartProps,
  context: Context<typeof NavigationRailSectionItems>,
) {
  const bindings: Props = { ...props, ref: [composePartRef(context.parts.root), ref], children };
  return render ? render(bindings, {}) : <div {...bindings} />;
}
NavigationRailSectionItems.meta = {
  name: "navigation-rail-section-items",
  parts: ["root"],
} as const;
