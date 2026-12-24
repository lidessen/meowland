import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Context,
  type Props,
} from "meowjsx";
import { Button, type ButtonProps } from "./button";
import { createRovingFocus } from "../behaviors";
import { activeElementInRoot } from "../shared/dom-root";

export interface ToolbarProps extends Props {
  /** Supply the name with aria-label or aria-labelledby. */
  label?: never;
  /** Fixed for the mount. */
  orientation?: "horizontal" | "vertical";
  render?: (props: Props) => Child;
}
export interface ToolbarPartProps extends Props {
  render?: (props: Props) => Child;
}
export interface ToolbarItemProps extends ButtonProps {
  href?: never;
  as?: never;
}
interface ToolbarScope {
  parts: Context<typeof Toolbar>["parts"];
  orientation: "horizontal" | "vertical";
}
const toolbarContext = createContext<ToolbarScope | null>(null);
function useToolbar() {
  const scope = useContext(toolbarContext);
  if (!scope) throw new Error("Toolbar parts require a Toolbar");
  return scope;
}

const actionSelector =
  'button, a[href], input[type="button"], input[type="submit"], input[type="reset"]';
const compositeSelector =
  '[role="toolbar"], dialog, [role="dialog"], [role="alertdialog"], [role="menu"], [role="menubar"], [role="tablist"], [role="listbox"], [role="tree"], [role="grid"], [role="radiogroup"], [role="combobox"], [contenteditable]:not([contenteditable="false"])';

/** Rove native actions only; editing and composite controls keep their own keyboard contract. */
function mountToolbar(root: HTMLElement, orientation: "horizontal" | "vertical") {
  const attributes = new Map<HTMLElement, { original: string | null; applied: string | null }>();
  const keys = new WeakMap<HTMLElement, string>();
  const optedIn = new WeakSet<HTMLElement>();
  let nextKey = 0;
  let actions: HTMLElement[] = [];
  let disposed = false;
  const view = root.ownerDocument.defaultView!;
  const keyFor = (element: HTMLElement) => {
    let key = keys.get(element);
    if (key === undefined) {
      key = String(nextKey++);
      keys.set(element, key);
    }
    return key;
  };
  const roving = createRovingFocus({
    orientation,
    items: () => actions.map((el) => ({ key: keyFor(el), el })),
  });
  const absorb = (records: MutationRecord[]) => {
    for (const record of records) {
      if (record.type !== "attributes" || record.attributeName !== "tabindex") continue;
      const element = record.target as HTMLElement;
      const owned = attributes.get(element);
      if (owned) {
        // Even a caller writing the same -1 is an explicit opt-out, not our own mutation.
        owned.original = element.getAttribute("tabindex");
        owned.applied = null;
      }
      optedIn.delete(element);
    }
  };
  const restore = (element: HTMLElement) => {
    const owned = attributes.get(element)!;
    if (owned.applied !== null && element.getAttribute("tabindex") === owned.applied) {
      if (owned.original === null) element.removeAttribute("tabindex");
      else element.setAttribute("tabindex", owned.original);
    }
    attributes.delete(element);
  };
  const eligible = (element: HTMLElement) => {
    const boundary = element.closest(compositeSelector);
    const owned = attributes.get(element);
    const original = owned ? owned.original : element.getAttribute("tabindex");
    const style = view.getComputedStyle(element);
    return (
      boundary === root &&
      (!(original !== null && Number(original) < 0) || optedIn.has(element)) &&
      !element.matches(':disabled, [aria-disabled="true"]') &&
      !element.closest('[hidden], [inert], [aria-hidden="true"]') &&
      style.visibility !== "hidden" &&
      style.visibility !== "collapse" &&
      element.getClientRects().length > 0
    );
  };
  const observe = () =>
    observer.observe(root, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: [
        "tabindex",
        "disabled",
        "aria-disabled",
        "aria-hidden",
        "hidden",
        "inert",
        "class",
        "style",
        "role",
        "href",
        "type",
        "contenteditable",
      ],
    });
  const reconcile = (records: MutationRecord[] = []) => {
    if (disposed) return;
    absorb([...records, ...observer.takeRecords()]);
    observer.disconnect();
    actions = [...root.querySelectorAll<HTMLElement>(actionSelector)].filter(eligible);
    for (const element of attributes.keys()) if (!actions.includes(element)) restore(element);
    roving.reconcile();
    for (const element of actions) {
      let owned = attributes.get(element);
      if (!owned) {
        owned = { original: element.getAttribute("tabindex"), applied: null };
        attributes.set(element, owned);
      }
      const value = String(roving.tabIndex(keyFor(element)));
      if (element.getAttribute("tabindex") !== value) element.setAttribute("tabindex", value);
      owned.applied = value;
    }
    observe();
  };
  const observer = new view.MutationObserver(reconcile);
  const onFocus = () => {
    reconcile();
    const focused = activeElementInRoot(root);
    if (focused instanceof view.HTMLElement && focused.matches(actionSelector))
      optedIn.add(focused);
    reconcile();
  };
  const onClick = (event: MouseEvent) => {
    reconcile();
    const target = (event.target as Element).closest<HTMLElement>(actionSelector);
    if (target && target.closest(compositeSelector) === root) optedIn.add(target);
    reconcile();
  };
  const onResize = () => reconcile();
  const onKeyDown = (event: KeyboardEvent) => {
    reconcile();
    const target = (event.target as Element).closest<HTMLElement>(actionSelector);
    if (target && actions.includes(target)) roving.keydown(event);
  };
  root.addEventListener("focusin", onFocus);
  root.addEventListener("click", onClick);
  root.addEventListener("keydown", onKeyDown);
  view.addEventListener("resize", onResize);
  observe();
  queueMicrotask(() => reconcile());
  return () => {
    absorb(observer.takeRecords());
    disposed = true;
    observer.disconnect();
    root.removeEventListener("focusin", onFocus);
    root.removeEventListener("click", onClick);
    root.removeEventListener("keydown", onKeyDown);
    view.removeEventListener("resize", onResize);
    for (const element of attributes.keys()) restore(element);
    roving.dispose();
  };
}

/**
 * A group of related controls that shares one Tab stop; the arrow keys move between them.
 * @keyboard ArrowRight, ArrowLeft | Move between horizontal toolbar actions in text order.
 * @keyboard ArrowDown, ArrowUp | Move between vertical toolbar actions.
 * @keyboard Home, End | Focus the first or last available toolbar action.
 * @keyboard Tab, Shift+Tab | Visit the toolbar's current action and any controls with their own Tab stops.
 */
export function Toolbar(
  { children, orientation = "horizontal", render, ref, ...props }: ToolbarProps,
  context: Context<typeof Toolbar>,
) {
  const scope = { parts: context.parts, orientation };
  const bindings: Props = {
    ...props,
    role: "toolbar",
    "aria-orientation": orientation,
    "data-orientation": orientation,
    ref: [
      composePartRef(context.parts.root),
      ref,
      (root: HTMLElement) => mountToolbar(root, orientation),
    ],
    children: <toolbarContext.Provider value={scope}>{children}</toolbarContext.Provider>,
  };
  return render ? render(bindings) : <div {...bindings} />;
}
Toolbar.meta = { name: "toolbar", parts: ["root", "group", "separator", "item"] } as const;

/** Groups related toolbar actions without claiming their keyboard events. */
export function ToolbarGroup({ render, ref, ...props }: ToolbarPartProps) {
  const scope = useToolbar();
  const bindings: Props = {
    ...props,
    role: "group",
    ref: [composePartRef(scope.parts.group), ref],
  };
  return render ? render(bindings) : <div {...bindings} />;
}
/** A non-focusable divider across the toolbar's action axis. */
export function ToolbarSeparator({ render, ref, ...props }: ToolbarPartProps) {
  const scope = useToolbar();
  const bindings: Props = {
    ...props,
    role: "separator",
    "aria-orientation": scope.orientation === "horizontal" ? "vertical" : "horizontal",
    ref: [composePartRef(scope.parts.separator), ref],
  };
  return render ? render(bindings) : <span {...bindings} />;
}
/** A Button in the toolbar; render may forward its bindings to a native link. */
export function ToolbarItem({ ref, ...props }: ToolbarItemProps) {
  const scope = useToolbar();
  return <Button {...props} ref={[composePartRef(scope.parts.item), ref]} />;
}
