import { composePartRef, h, type Child, type Context, type Props } from "meowjsx";
import { derived, mapSignal, signal, unwrap, type MaybeSignal, type Signal } from "meowjsx/signal";
import { deferStaticAttribute } from "meowjsx/web";
import { createRovingFocus, createTypeahead, isEditableTarget, isTypeaheadKey } from "../behaviors";
import { defineController } from "../internal/controller";
import { createStatePartScope } from "../internal/part-scope";
import { bindAgentActions } from "../internal/agent-actions";
import { createAnnouncements } from "../internal/announcer";
import {
  createPopup,
  readPopupAnchor,
  shortcutLayerPriority,
  type PopupAnchor,
} from "../internal/popup";
import { createPopupSession } from "../internal/popup-session";
import { registerElementShortcut, shortcutOrigin } from "../internal/shortcuts";
import {
  createActivationOrigin,
  createChangeDetails,
  type ActionChangeReason,
  type ChangeDetails,
  type ChangeSource,
  type PopupChangeReason,
} from "../shared/change-details";
import { activeElementInRoot } from "../shared/dom-root";
import { elementId } from "../shared/element-id";
import type { PopoverAnchor } from "./popover";
import { attachPartAttributes } from "../internal/part-attributes";

export type MenuOpenChangeReason = PopupChangeReason;
/** How an `open()` request ended: the next close, an abort, or the menu unmounting. */
export interface MenuResult {
  reason: MenuOpenChangeReason | "abort" | "unmount";
  source: ChangeDetails<MenuOpenChangeReason>["source"];
}
export interface MenuController {
  /**
   * Opens the menu and settles once, on its next close, abort or unmount. An `anchor` places the
   * content against an element, rect or point instead of the trigger.
   */
  open(options?: { anchor?: PopupAnchor; signal?: AbortSignal }): Promise<MenuResult>;
  close(): boolean;
  toggle(): boolean;
  setOpen(value: boolean, options?: { reason?: MenuOpenChangeReason; event?: Event }): boolean;
  isOpen(): boolean;
  /**
   * Runs the open item with this `value`, in this menu or an open submenu, as if it were pressed:
   * its `onAction` receives the `imperative` reason and can cancel. Returns `false` when no such
   * item is open, it is disabled or pending, or the action was canceled.
   */
  select(value: string): boolean;
}
const menuController = defineController<MenuController>("Menu", {
  open: () => Promise.resolve({ reason: "unmount", source: "programmatic" }),
  close: false,
  toggle: false,
  setOpen: false,
  isOpen: false,
  select: false,
});
export function createMenuController(): MenuController {
  return menuController.create();
}

export interface MenuProps extends Props {
  id?: string;
  open?: MaybeSignal<boolean>;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails<PopupChangeReason>) => void;
  dismissible?: MaybeSignal<boolean>;
  onDismissAttempt?: (attempt: { reason: PopupChangeReason; event: Event }) => void;
  controller?: MenuController;
  render?: (props: Props, state: { readonly open: Signal<boolean> }) => Child;
}
interface MenuScope {
  id: string;
  state: Signal<boolean>;
  parts: Context<typeof Menu>["parts"];
  parent?: MenuScope;
  children: Set<MenuScope>;
  /** Item activations by `value`, for `MenuController.select`. */
  items: Map<string, (source?: "agent") => boolean>;
  roving: ReturnType<typeof createRovingFocus>;
  typeahead: ReturnType<typeof createTypeahead>;
  root: HTMLElement | null;
  trigger: HTMLElement | null;
  content: HTMLElement | null;
  contentId: ReturnType<typeof signal<string>>;
  triggerId: ReturnType<typeof signal<string | undefined>>;
  point?: { x: number; y: number };
  imperativeAnchor?: PopupAnchor;
  request(next: boolean, reason: PopupChangeReason, event?: Event, source?: ChangeSource): boolean;
  closeTree(reason: PopupChangeReason, event?: Event, source?: ChangeSource): void;
  focusEdge(last?: boolean): void;
  sync(): void;
  reanchor(): void;
  attach(element: HTMLElement): () => void;
  configure(settings: Parameters<ReturnType<typeof createPopup>["configure"]>[0]): void;
}
const menuContext = createStatePartScope<MenuScope>("Menu");
export function useMenuScope(): MenuScope {
  return menuContext.use();
}
/**
 * A command menu. Use MenuTrigger and MenuContent to compose its surface.
 * @keyboard Enter, Space | Activate the default trigger and focus the first available item when opening.
 * @keyboard ArrowDown, ArrowUp | On the root trigger, open and focus the first or last available item.
 * @keyboardFrom MenuContent
 */
export function Menu(
  {
    id = elementId("menu"),
    open,
    defaultOpen,
    onOpenChange,
    dismissible = true,
    onDismissAttempt,
    controller,
    children,
    render,
    ref,
    ...props
  }: MenuProps,
  context: Context<typeof Menu>,
) {
  const parent = menuContext.peek() ?? undefined;
  const local = signal(defaultOpen ?? false);
  const current = open === undefined ? local : open;
  const state = derived(() => Boolean(unwrap(current)));
  const session = createPopupSession<MenuOpenChangeReason, MenuResult>(current, (origin) => origin);
  const keys = new WeakMap<HTMLElement, string>();
  let nextKey = 0;
  const roving = createRovingFocus({
    orientation: "vertical",
    items: () => {
      const content = scope.content;
      return Array.from(content?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])
        .filter((element) => element.closest('[role="menu"]') === content)
        .map((el) => {
          let key = keys.get(el);
          if (key === undefined) {
            key = String(nextKey++);
            keys.set(el, key);
          }
          return { key, el };
        });
    },
  });
  const typeahead = createTypeahead(500);
  const scope: MenuScope = {
    id,
    state,
    parts: context.parts,
    parent,
    children: new Set(),
    items: new Map(),
    roving,
    typeahead,
    root: null,
    trigger: null,
    content: null,
    contentId: signal(id),
    triggerId: signal<string | undefined>(undefined),
    request(next, reason, event, source) {
      if (next === state.value) return false;
      if (next && reason === "trigger-press") scope.imperativeAnchor = undefined;
      if (
        next &&
        ((parent && !parent.state.value) ||
          scope.trigger?.matches(':disabled, [aria-disabled="true"]'))
      )
        return false;
      if (
        !next &&
        (reason === "escape-key" || reason === "outside-press" || reason === "focus-out")
      ) {
        if (event) onDismissAttempt?.({ reason, event });
        if (!unwrap(dismissible)) return false;
      }
      if (open !== undefined && !onOpenChange) return false;
      const details = createChangeDetails(reason, event, source);
      const apply = () => {
        onOpenChange?.(next, details);
        if (details.canceled) return false;
        if (open === undefined) local.value = next;
        popup.sync();
        return true;
      };
      return next ? apply() : session.close(details, apply);
    },
    closeTree(reason, event, source) {
      scope.request(false, reason, event, source);
      parent?.closeTree(reason, event, source);
    },
    focusEdge(last = false) {
      queueMicrotask(() => {
        if (!state.value) return;
        const available = roving.available();
        const item = last ? available.at(-1) : available[0];
        if (item) roving.focus(item.key);
      });
    },
    sync: () => popup.sync(),
    reanchor: () => popup.reanchor(),
    attach(element) {
      scope.content = element;
      const detach = popup.attach(element);
      return () => {
        detach();
        if (scope.content === element) scope.content = null;
      };
    },
    configure: (settings) => popup.configure(settings),
  };
  let rootScope: MenuScope = scope;
  while (rootScope.parent) rootScope = rootScope.parent;
  const popup = createPopup({
    getOpen: () => state.value,
    anchor: () => scope.trigger ?? scope.root,
    isInside: (path) => {
      const trigger = rootScope === scope ? null : rootScope.trigger;
      return !!trigger && path.includes(trigger);
    },
    requestClose(reason, event) {
      if (reason === "outside-press" && parent) {
        let insideAncestor = false;
        for (let level: MenuScope | undefined = parent; level; level = level.parent)
          if (level.content && event.composedPath().includes(level.content)) insideAncestor = true;
        if (!insideAncestor) {
          scope.closeTree(reason, event);
          return !state.value;
        }
      }
      return scope.request(false, reason, event);
    },
  });
  parent?.children.add(scope);
  // A controlled proposal can be accepted before the owner changes the open state.
  const unsubscribe = state.subscribe((value) => {
    if (!value) {
      typeahead.reset();
      scope.children.forEach((child) => child.request(false, "close-press"));
    } else
      parent?.children.forEach((child) => {
        if (child !== scope) child.request(false, "close-press");
      });
    popup.sync();
  });
  let unbindController = () => {};
  if (controller) {
    const find = (level: MenuScope, value: string): ((source?: "agent") => boolean) | undefined => {
      if (!level.state.value) return undefined;
      const own = level.items.get(value);
      if (own) return own;
      for (const child of level.children) {
        const nested = find(child, value);
        if (nested) return nested;
      }
      return undefined;
    };
    unbindController = menuController.bind(controller, {
      isOpen: () => state.value,
      select: (value) => find(scope, value)?.() ?? false,
      setOpen: (next, options) =>
        scope.request(next, options?.reason ?? "imperative", options?.event),
      close: () => scope.request(false, "imperative"),
      toggle: () => scope.request(!state.value, "imperative"),
      open: (options) =>
        session.open(options?.signal, {
          prepare() {
            const previousPoint = scope.point;
            const previousAnchor = scope.imperativeAnchor;
            scope.point = undefined;
            scope.imperativeAnchor = options?.anchor;
            if (state.value) popup.reanchor();
            return () => {
              scope.point = previousPoint;
              scope.imperativeAnchor = previousAnchor;
            };
          },
          show: () => scope.request(true, "imperative"),
          hide: () => scope.request(false, "imperative"),
        }),
    });
  }
  context.onCleanup(() => {
    unsubscribe();
    typeahead.reset();
    roving.dispose();
    parent?.children.delete(scope);
    session.dispose();
    unbindController();
  });
  const bindings: Props = {
    ...props,
    "data-open": mapSignal(state, (value) => (value ? "" : undefined)),
    ref: [
      composePartRef(context.parts.root),
      ref,
      (element: HTMLElement) => {
        scope.root = element;
        const revoke = bindAgentActions(element, context.parts.root, {
          open: () => scope.request(true, "imperative", undefined, "agent"),
          close: () => scope.request(false, "imperative", undefined, "agent"),
          setOpen: (value) =>
            typeof value === "boolean" && scope.request(value, "imperative", undefined, "agent"),
        });
        return () => {
          revoke?.();
          if (scope.root === element) scope.root = null;
        };
      },
    ],
    children: <menuContext.Provider value={scope}>{children}</menuContext.Provider>,
  };
  attachPartAttributes(bindings);
  return render ? render(bindings, { open: state }) : <div {...bindings} />;
}
Menu.meta = {
  name: "menu",
  parts: [
    "root",
    "trigger",
    "content",
    "item",
    "icon",
    "label",
    "shortcut",
    "group",
    "heading",
    "separator",
    "branch",
  ],
  agent: ["open", "close", "setOpen", "press"],
} as const;

export interface MenuPartProps extends Props {
  render?: (props: Props, state: { readonly open: Signal<boolean> }) => Child;
}
export function MenuTrigger({
  children,
  render,
  ref,
  shortcut,
  ...props
}: MenuPartProps & { shortcut?: string }) {
  const scope = useMenuScope();
  const sub = !!scope.parent;
  // WebKit can deliver a touch tap click as mouse after focus-out closes the submenu; record
  // pointerdown open-touch intent so click closes instead of reopening.
  let touchDismiss = false;
  const id = typeof props.id === "string" ? props.id : `${scope.id}-trigger`;
  scope.triggerId.value = id;
  const bindings: Props = {
    ...props,
    id,
    type: "button",
    role: sub ? "menuitem" : undefined,
    "aria-haspopup": "menu",
    "aria-expanded": mapSignal(scope.state, String),
    "aria-controls": deferStaticAttribute(scope.contentId),
    "data-open": mapSignal(scope.state, (value) => (value ? "" : undefined)),
    ref: [
      composePartRef(scope.parts.trigger),
      ...(sub ? [composePartRef(scope.parts.item)] : []),
      ref,
      (element: HTMLElement) => {
        scope.trigger = element;
        const rememberPointer = (event: PointerEvent) => {
          touchDismiss = event.pointerType === "touch" && scope.state.value;
        };
        const clearPointer = () => {
          touchDismiss = false;
        };
        if (sub) {
          element.addEventListener("pointerdown", rememberPointer);
          element.addEventListener("pointercancel", clearPointer);
        }
        const releaseShortcut = registerElementShortcut(element, shortcut, () =>
          sub && !scope.parent?.state.value ? -1 : shortcutLayerPriority(element),
        );
        scope.sync();
        return () => {
          if (sub) {
            element.removeEventListener("pointerdown", rememberPointer);
            element.removeEventListener("pointercancel", clearPointer);
          }
          releaseShortcut();
          if (scope.trigger === element) {
            scope.trigger = null;
            if (scope.triggerId.value === id) scope.triggerId.value = undefined;
          }
        };
      },
    ],
    onKeyDown: (event: KeyboardEvent) => {
      if (typeof props.onKeyDown === "function") props.onKeyDown(event);
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        (event.currentTarget as HTMLElement).matches(':disabled, [aria-disabled="true"]')
      )
        return;
      if (
        (!sub && (event.key === "ArrowDown" || event.key === "ArrowUp")) ||
        (sub && event.key === "ArrowRight")
      ) {
        event.preventDefault();
        event.stopPropagation();
        scope.request(true, "trigger-press", event);
        scope.focusEdge(event.key === "ArrowUp");
      }
    },
    onClick: (event: MouseEvent) => {
      if (typeof props.onClick === "function") props.onClick(event);
      if (
        event.defaultPrevented ||
        (event.currentTarget as HTMLElement).matches(':disabled, [aria-disabled="true"]')
      ) {
        touchDismiss = false;
        return;
      }
      const dismiss =
        touchDismiss && (event.detail > 0 || (event as PointerEvent).pointerType === "touch");
      touchDismiss = false;
      // A touch tap on an open submenu trigger closes only that level; hover-pinned clicks keep it.
      const next = sub ? !dismiss : !scope.state.value;
      scope.request(next, "trigger-press", shortcutOrigin(event));
      if (scope.state.value) scope.focusEdge();
    },
  };
  attachPartAttributes(bindings);
  return render ? (
    render(bindings, { open: scope.state })
  ) : (
    <button {...bindings}>{children}</button>
  );
}
export interface MenuSubTriggerProps extends MenuPartProps {}
export function MenuSubTrigger(props: MenuSubTriggerProps) {
  return MenuTrigger(props);
}

export interface MenuContentProps extends MenuPartProps {
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  sideOffset?: number;
  alignOffset?: number;
  collisionPadding?: number;
  anchor?: PopoverAnchor;
}
/**
 * The menu surface that contains its commands and branches.
 * @keyboard ArrowDown, ArrowUp | Move among available items in the active menu.
 * @keyboard Home, End | Focus the first or last available item in the active menu.
 * @keyboard Typing | Focus an available item whose label matches the typed prefix.
 * @keyboard Enter, Space | Activate the focused item.
 * @keyboard ArrowRight | Enter the focused submenu.
 * @keyboard ArrowLeft | Request close of the active submenu and return to its trigger on close.
 * @keyboard Escape | Request close of the topmost menu.
 * @keyboard Tab, Shift+Tab | Request close of the menu chain and follow native focus order.
 */
export function MenuContent({
  children,
  render,
  ref,
  side,
  align,
  sideOffset,
  alignOffset,
  collisionPadding,
  anchor,
  ...props
}: MenuContentProps) {
  const scope = useMenuScope();
  const id = typeof props.id === "string" ? props.id : scope.id;
  scope.contentId.value = id;
  scope.configure({
    side: side ?? (scope.parent ? "right" : "bottom"),
    align,
    sideOffset,
    alignOffset,
    collisionPadding,
    positionAnchor: () => scope.point ?? readPopupAnchor(scope.imperativeAnchor ?? anchor),
  });
  const bindings: Props = {
    "aria-labelledby": deferStaticAttribute(scope.triggerId),
    ...props,
    id,
    popover: "manual",
    role: "menu",
    tabIndex: -1,
    "data-open": mapSignal(scope.state, (value) => (value ? "" : undefined)),
    "data-closed": mapSignal(scope.state, (value) => (value ? undefined : "")),
    ref: [composePartRef(scope.parts.content), ref, scope.attach],
    onKeyDown: (event: KeyboardEvent) => {
      if (typeof props.onKeyDown === "function") props.onKeyDown(event);
      if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
      const target = event.target as Element | null;
      const content = scope.content;
      if (!content || target?.closest('[role="menu"]') !== content) return;
      if (event.key === "Tab" && !event.ctrlKey && !event.metaKey) {
        scope.closeTree("close-press", event);
        event.stopPropagation();
        return;
      }
      if (event.altKey || event.ctrlKey || event.metaKey || isEditableTarget(target)) return;
      if (event.key === "ArrowLeft" && scope.parent) {
        scope.typeahead.reset();
        event.preventDefault();
        event.stopPropagation();
        scope.request(false, "close-press", event);
        return;
      }
      if (event.key === "Enter") {
        scope.typeahead.reset();
        return;
      }
      if (!isTypeaheadKey(event) || (event.key === " " && !scope.typeahead.active())) {
        if (scope.roving.keydown(event, { allowShift: true, enterFromEdge: target === content }))
          scope.typeahead.reset();
        return;
      }
      const items = scope.roving.available();
      if (!items.length) {
        if (event.key === " " && scope.typeahead.active()) event.preventDefault();
        return;
      }
      event.preventDefault();
      const focused = activeElementInRoot(content);
      const next = scope.typeahead(
        event.key,
        items.map(
          ({ el }) =>
            el.querySelector<HTMLElement>('[data-slot="menu-label"]')?.textContent?.trim() ??
            el.textContent?.trim() ??
            "",
        ),
        items.findIndex(({ el }) => el === focused),
      );
      const match = items[next];
      if (match) scope.roving.focus(match.key);
    },
  };
  attachPartAttributes(bindings);
  return render ? render(bindings, { open: scope.state }) : <div {...bindings}>{children}</div>;
}
export interface MenuSubContentProps extends MenuContentProps {}
export function MenuSubContent(props: MenuSubContentProps) {
  return MenuContent(props);
}

export interface MenuItemProps extends Props {
  /** Names the item for `MenuController.select`; unique within its menu. Fixed for the mount. */
  value?: string;
  shortcut?: string;
  disabled?: MaybeSignal<boolean>;
  onAction?: (details: ChangeDetails<ActionChangeReason>) => void | Promise<void>;
  /** Live copy for an action failure announcement. */
  labels?: MaybeSignal<{ actionError?: string }>;
  render?: (
    props: Props,
    state: {
      readonly disabled: Signal<boolean>;
      readonly pending: Signal<boolean>;
      readonly error: Signal<boolean>;
    },
  ) => Child;
}
export function MenuItem(
  {
    children,
    render,
    ref,
    value,
    disabled = false,
    onAction,
    labels,
    shortcut,
    ...props
  }: MenuItemProps,
  context: Context<typeof Menu>,
) {
  const scope = useMenuScope();
  const unavailable = derived(() => {
    const ariaDisabled = unwrap(props["aria-disabled"]);
    return Boolean(unwrap(disabled)) || ariaDisabled === "true" || ariaDisabled === true;
  });
  const pending = signal(false),
    error = signal(false);
  const announcements = onAction ? createAnnouncements(context.runtime) : undefined;
  const origin = createActivationOrigin();
  let element: HTMLElement | undefined;
  let programmatic: { accepted: boolean; source?: "agent" } | undefined;
  let alive = true;
  context.onCleanup(() => {
    alive = false;
  });
  const activate = (source?: "agent") => {
    if (!element?.isConnected || unavailable.value || pending.value) return false;
    for (let level: MenuScope | undefined = scope; level; level = level.parent)
      if (!level.state.value) return false;
    const request: { accepted: boolean; source?: "agent" } = { accepted: false, source };
    programmatic = request;
    try {
      element.click();
      return request.accepted;
    } finally {
      programmatic = undefined;
    }
  };
  if (value !== undefined) {
    if (scope.items.has(value)) throw new Error(`Menu item value "${value}" is already in use`);
    scope.items.set(value, activate);
    context.onCleanup(() => {
      if (scope.items.get(value) === activate) scope.items.delete(value);
    });
  }
  const bindings: Props = {
    ...props,
    role: "menuitem",
    type: "button",
    tabIndex: -1,
    disabled: derived(() => Boolean(unwrap(disabled))),
    "aria-disabled": mapSignal(unavailable, (value) => (value ? "true" : undefined)),
    ref: [
      composePartRef(scope.parts.item),
      ref,
      (node: HTMLElement) => {
        element = node;
        const releaseShortcut = registerElementShortcut(node, shortcut, () =>
          scope.state.value && !unavailable.value && !pending.value
            ? shortcutLayerPriority(node)
            : -1,
        );
        const revoke = bindAgentActions(node, scope.parts.item, {
          press: () => activate("agent"),
        });
        return () => {
          revoke?.();
          releaseShortcut();
          if (element === node) element = undefined;
        };
      },
    ],
    onKeyDown: (event: KeyboardEvent) => {
      origin.remember(event);
      if (typeof props.onKeyDown === "function") props.onKeyDown(event);
      if (
        !event.defaultPrevented &&
        event.key === " " &&
        !scope.typeahead.active() &&
        !event.isComposing &&
        event.keyCode !== 229 &&
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        (event.currentTarget as HTMLElement).matches("a[href]")
      ) {
        event.preventDefault();
        (event.currentTarget as HTMLElement).click();
      }
    },
    onClick: (event: MouseEvent) => {
      if (unavailable.value || pending.value) {
        event.preventDefault();
        return;
      }
      const activation = programmatic;
      if (typeof props.onClick === "function") props.onClick(event);
      if (event.defaultPrevented) return;
      const clickOrigin = shortcutOrigin(event);
      const details = createChangeDetails(
        activation ? "imperative" : "action-press",
        activation ? undefined : clickOrigin === event ? origin.take(event) : clickOrigin,
        activation?.source,
      );
      let result: void | Promise<void>;
      try {
        result = onAction?.(details);
      } catch {
        error.value = true;
        announcements?.announce(unwrap(labels)?.actionError ?? "Action failed.", "assertive");
        event.preventDefault();
        return;
      }
      if (details.canceled) {
        event.preventDefault();
        return;
      }
      if (result) {
        pending.value = true;
        void result
          .catch(() => {
            if (alive) {
              error.value = true;
              announcements?.announce(unwrap(labels)?.actionError ?? "Action failed.", "assertive");
            }
          })
          .finally(() => {
            if (alive) pending.value = false;
          });
      }
      if (activation) activation.accepted = true;
      scope.closeTree("close-press", clickOrigin, details.source);
    },
  };
  attachPartAttributes(bindings);
  return render ? (
    render(bindings, { disabled: unavailable, pending, error })
  ) : (
    <button {...bindings}>{children}</button>
  );
}

export interface MenuSubProps {
  children?: Child;
}
export function MenuSub({ children }: MenuSubProps) {
  const parent = useMenuScope();
  let close: ReturnType<typeof setTimeout> | undefined;
  let openedByHover = false;
  const clearClose = () => {
    clearTimeout(close);
    close = undefined;
  };
  const ownTrigger = (branch: HTMLElement) => {
    const trigger = branch.querySelector<HTMLElement>('[aria-haspopup="menu"]');
    return trigger && !trigger.matches(':disabled, [aria-disabled="true"]') ? trigger : null;
  };
  const open = signal(false);
  return (
    <div
      ref={[
        composePartRef(parent.parts.branch),
        (node: HTMLElement) => {
          const pinOnArrowRight = (event: KeyboardEvent) => {
            if (
              !open.value ||
              event.key !== "ArrowRight" ||
              event.isComposing ||
              event.altKey ||
              event.ctrlKey ||
              event.metaKey
            )
              return;
            if (ownTrigger(node)?.contains(event.target as Node | null)) {
              clearClose();
              openedByHover = false;
            }
          };
          node.addEventListener("keydown", pinOnArrowRight, true);
          return () => {
            node.removeEventListener("keydown", pinOnArrowRight, true);
            clearClose();
          };
        },
      ]}
      onPointerEnter={(event: PointerEvent) => {
        if (event.pointerType === "touch") return;
        if (!ownTrigger(event.currentTarget as HTMLElement)) return;
        clearClose();
        if (!open.value) {
          openedByHover = true;
          open.value = true;
        }
      }}
      onPointerLeave={(event: PointerEvent) => {
        if (event.pointerType === "touch" || !openedByHover) return;
        clearClose();
        close = setTimeout(() => {
          close = undefined;
          openedByHover = false;
          open.value = false;
        }, 180);
      }}
      onClick={(event: MouseEvent) => {
        if (event.defaultPrevented) return;
        const trigger = ownTrigger(event.currentTarget as HTMLElement);
        if (!trigger?.contains(event.target as Node | null)) return;
        clearClose();
        openedByHover = false;
      }}
    >
      <Menu
        open={open}
        onOpenChange={(value) => {
          clearClose();
          openedByHover = false;
          open.value = value;
        }}
      >
        {children}
      </Menu>
    </div>
  );
}

function part(
  name: "group" | "heading" | "separator" | "label" | "icon" | "shortcut",
  role?: string,
) {
  return ({ children, render, ref, ...props }: MenuPartProps) => {
    const scope = useMenuScope();
    const bindings: Props = { ...props, role, ref: [composePartRef(scope.parts[name]), ref] };
    attachPartAttributes(bindings);
    return render ? render(bindings, { open: scope.state }) : <div {...bindings}>{children}</div>;
  };
}
export interface MenuGroupProps extends MenuPartProps {}
export function MenuGroup(props: MenuGroupProps) {
  return part("group", "group")(props);
}
export interface MenuGroupLabelProps extends MenuPartProps {}
export function MenuGroupLabel(props: MenuGroupLabelProps) {
  return part("heading")(props);
}
export interface MenuSeparatorProps extends MenuPartProps {}
export function MenuSeparator(props: MenuSeparatorProps) {
  return part("separator", "separator")(props);
}
export interface MenuLabelProps extends MenuPartProps {}
export function MenuLabel(props: MenuLabelProps) {
  return part("label")(props);
}
export interface MenuIconProps extends MenuPartProps {}
export function MenuIcon(props: MenuIconProps) {
  return part("icon")(props);
}
export interface MenuShortcutProps extends MenuPartProps {}
export function MenuShortcut(props: MenuShortcutProps) {
  return part("shortcut")(props);
}
