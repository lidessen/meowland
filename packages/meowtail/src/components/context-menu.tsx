import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Context,
  type Props,
} from "meowjsx";
import { mapSignal, type Signal } from "meowjsx/signal";
import { deferStaticAttribute } from "meowjsx/web";
import {
  Menu,
  createMenuController,
  useMenuScope,
  type MenuController,
  type MenuProps,
} from "./menu";
import { attachPartAttributes } from "../internal/part-attributes";

const contextMenuParts = createContext<Context<typeof ContextMenu>["parts"] | undefined>(undefined);
/** Opens and closes a ContextMenu. `open({ anchor })` places it at a point or element. */
export type ContextMenuController = MenuController;
export function createContextMenuController(): ContextMenuController {
  return createMenuController();
}
export interface ContextMenuProps extends MenuProps {}
/**
 * A menu opened at a pointer position or by the keyboard context-menu key.
 * @keyboard ContextMenu, Shift+F10 | On the context region, open the menu and focus its first available item.
 * @keyboardFrom MenuContent
 */
export function ContextMenu(
  { children, ref, ...props }: ContextMenuProps,
  context: Context<typeof ContextMenu>,
) {
  return (
    <div ref={[composePartRef(context.parts.root), ref]}>
      <contextMenuParts.Provider value={context.parts}>
        <Menu {...props}>{children}</Menu>
      </contextMenuParts.Provider>
    </div>
  );
}
ContextMenu.meta = { name: "context-menu", parts: ["root", "trigger"] } as const;
export interface ContextMenuTriggerProps extends Props {
  render?: (props: Props, state: { readonly open: Signal<boolean> }) => Child;
}
export function ContextMenuTrigger({ children, render, ref, ...props }: ContextMenuTriggerProps) {
  const scope = useMenuScope();
  const parts = useContext(contextMenuParts);
  if (!parts) throw new Error("ContextMenuTrigger must be rendered inside ContextMenu");
  const id = typeof props.id === "string" ? props.id : `${scope.id}-trigger`;
  scope.triggerId.value = id;
  const openAt = (x: number, y: number, event: Event) => {
    scope.point = { x, y };
    if (scope.state.value) {
      scope.reanchor();
      scope.focusEdge();
      return true;
    }
    const accepted = scope.request(true, "trigger-press", event);
    if (accepted && scope.state.value) scope.focusEdge();
    return accepted && scope.state.value;
  };
  const bindings: Props = {
    ...props,
    id,
    "aria-haspopup": "menu",
    "aria-expanded": mapSignal(scope.state, String),
    "aria-controls": deferStaticAttribute(scope.contentId),
    ref: [
      composePartRef(parts.trigger),
      composePartRef(scope.parts.trigger),
      ref,
      (element: HTMLElement) => {
        scope.trigger = element;
        scope.sync();
        const dismiss = (event: PointerEvent) => {
          if (event.button !== 0 || !scope.state.value) return;
          if (scope.content && event.composedPath().includes(scope.content)) return;
          scope.request(false, "outside-press", event);
        };
        element.addEventListener("pointerdown", dismiss, true);
        return () => {
          element.removeEventListener("pointerdown", dismiss, true);
          if (scope.trigger === element) {
            scope.trigger = null;
            if (scope.triggerId.value === id) scope.triggerId.value = undefined;
          }
        };
      },
    ],
    onContextMenu: (event: MouseEvent) => {
      if (typeof props.onContextMenu === "function") props.onContextMenu(event);
      if (!event.defaultPrevented && openAt(event.clientX, event.clientY, event))
        event.preventDefault();
    },
    onKeyDown: (event: KeyboardEvent) => {
      if (typeof props.onKeyDown === "function") props.onKeyDown(event);
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
      )
        return;
      if (event.key !== "ContextMenu" && !(event.key === "F10" && event.shiftKey)) return;
      const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
      if (openAt(box.left, box.bottom, event)) event.preventDefault();
    },
  };
  attachPartAttributes(bindings);
  return render ? render(bindings, { open: scope.state }) : <div {...bindings}>{children}</div>;
}
