import { composePartRef, h, type Child, type Context, type Props } from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal } from "meowjsx/signal";
import { deferStaticAttribute } from "meowjsx/web";
import { PanelLeftIcon } from "../internal/chrome-icons";
import { bindAgentActions } from "../internal/agent-actions";
import { defineController } from "../internal/controller";
import { shortcutLayerPriority } from "../internal/popup";
import {
  sidebarShellContext,
  type SidebarProviderState,
  type SidebarShell,
  useSidebarShell,
} from "../internal/sidebar-shell";
import { registerElementShortcut, shortcutOrigin } from "../internal/shortcuts";
import {
  createChangeDetails,
  type ChangeDetails,
  type ChangeSource,
  type PopupChangeReason,
} from "../shared/change-details";
import { activeElementInRoot } from "../shared/dom-root";
import { Button } from "./button";
import { Drawer, DrawerContent } from "./drawer";
import { sidebarCompactBelow } from "./sidebar-provider.options";
import { attachPartAttributes } from "../internal/part-attributes";

export type { SidebarProviderState } from "../internal/sidebar-shell";
export type SidebarOpenChangeReason = PopupChangeReason;

export interface SidebarLabels {
  /** The accessible name of a `SidebarTrigger` with no name of its own. Defaults to "Toggle sidebar". */
  trigger?: string;
}

export interface SidebarProviderController {
  /** Whether the sidebar is open in its current presentation: inline when wide, the drawer when compact. */
  isOpen(): boolean;
  /** Whether the provider is narrower than the theme's compact breakpoint. */
  isCompact(): boolean;
  /** Whether the modal drawer is open. */
  isDrawerOpen(): boolean;
  /** Opens the sidebar in its current presentation. */
  open(options?: { reason?: SidebarOpenChangeReason; event?: Event }): boolean;
  /** Closes the sidebar in its current presentation. */
  close(options?: { reason?: SidebarOpenChangeReason; event?: Event }): boolean;
  /** Toggles the sidebar in its current presentation. */
  toggle(options?: { reason?: SidebarOpenChangeReason; event?: Event }): boolean;
}
const sidebarProviderController = defineController<SidebarProviderController>("SidebarProvider", {
  isOpen: false,
  isCompact: false,
  isDrawerOpen: false,
  open: false,
  close: false,
  toggle: false,
});
export function createSidebarProviderController(): SidebarProviderController {
  return sidebarProviderController.create();
}

export interface SidebarProviderProps extends Props {
  /** Controlled inline open state when provided; a Signal keeps it live. Defaults to a local state. */
  open?: MaybeSignal<boolean>;
  /** The initial inline open state when `open` is omitted. Defaults to `true`. */
  defaultOpen?: boolean;
  /**
   * Proposes an open change in the sidebar's current presentation (inline when wide, the drawer
   * when compact) before it applies; `details.cancel()` rejects it. A layout change that closes the
   * drawer is not reported.
   */
  onOpenChange?: (open: boolean, details: ChangeDetails<SidebarOpenChangeReason>) => void;
  /**
   * What a compact provider does with its sidebar. `"drawer"` presents the one sidebar as a modal
   * drawer; `"none"` hides it and leaves the narrow navigation to the host, which binds it to
   * `state.compact`. Fixed for the mount.
   */
  compactLayout?: "drawer" | "none";
  /** Fixed for the mount. Receives the provider's imperative actions. */
  controller?: SidebarProviderController;
  /** Live built-in copy for the shell's parts. */
  labels?: MaybeSignal<SidebarLabels>;
  /** Fixed for the mount. Receives the root bindings and the shell state. */
  render?: (props: Props, state: SidebarProviderState) => Child;
  className?: Props["className"];
}

/**
 * The root of an application shell: one `Sidebar` beside one `SidebarInset`. It owns whether the
 * sidebar is open, whether the shell is compact (the provider's own width against the theme's
 * breakpoint, not the viewport) and the drawer a compact shell presents the sidebar in. The sidebar
 * mounts once; when compact, that same element moves into the drawer, so ids, refs and state
 * survive. Render the `Sidebar` as a static child of the provider.
 * @keyboard Escape | Close the drawer when the shell is compact and the drawer is open.
 * @keyboard Tab, Shift+Tab | Keep focus inside the drawer while it is open.
 */
export function SidebarProvider(
  {
    open,
    defaultOpen = true,
    onOpenChange,
    compactLayout = "drawer",
    controller,
    labels,
    render,
    children,
    ref,
    ...props
  }: SidebarProviderProps,
  context: Context<typeof SidebarProvider>,
) {
  const local = signal(defaultOpen);
  const current = open === undefined ? local : open;
  const inlineOpen = derived(() => unwrap(current));
  const compact = signal(false);
  const drawerOpen = signal(false);
  const drawerLayout = compactLayout === "drawer";
  const presented = derived(() => compact.value && drawerLayout);
  const state: SidebarProviderState = { open: inlineOpen, compact, drawerOpen };
  const collapsible = signal<"offcanvas" | "icon" | "none">("offcanvas");
  // In the drawer the sidebar is presented by the dialog, never collapsed.
  const collapsed = derived(
    () => !presented.value && collapsible.value !== "none" && !inlineOpen.value,
  );

  let aside: HTMLElement | null = null;
  let drawer: HTMLElement | null = null;
  let marker: Comment | null = null;
  let lastTrigger: HTMLElement | null = null;
  const triggers = new Set<HTMLElement>();

  const visibleTrigger = () =>
    [...triggers].find(
      (element) =>
        element.isConnected && element.getClientRects().length > 0 && !element.closest("[inert]"),
    ) ?? null;
  const returnTarget = () => (lastTrigger?.isConnected ? lastTrigger : (visibleTrigger() ?? null));
  // When the container query hides the inline sidebar, the browser drops focus to the body before
  // the resize observer reports. The element that last held focus inside the sidebar is kept until
  // focus or a press lands elsewhere, so the shrink still knows focus was in the sidebar.
  let droppedFocus: HTMLElement | null = null;
  const asideHasFocus = () => {
    if (!aside) return null;
    const focused = activeElementInRoot(aside);
    if (focused && aside.contains(focused)) return focused as HTMLElement;
    const active = aside.ownerDocument.activeElement;
    const dropped = !active || active === aside.ownerDocument.body;
    return dropped && droppedFocus && aside.contains(droppedFocus) ? droppedFocus : null;
  };

  /** Move the one aside between its place in the shell and the drawer's dialog. */
  const place = () => {
    if (!aside || !drawer) return;
    if (presented.value) {
      if (aside.parentNode === drawer) return;
      marker ??= aside.ownerDocument.createComment("sidebar");
      aside.replaceWith(marker);
      drawer.append(aside);
    } else if (marker?.parentNode) {
      marker.replaceWith(aside);
      marker = null;
    }
  };
  const restore = () => {
    if (aside && marker?.parentNode) marker.replaceWith(aside);
    marker = null;
  };

  const commitDrawer = (next: boolean, details: ChangeDetails<SidebarOpenChangeReason>) => {
    onOpenChange?.(next, details);
    if (details.canceled) return false;
    drawerOpen.value = next;
    return true;
  };
  const request = (
    next: boolean,
    reason: SidebarOpenChangeReason,
    event?: Event,
    source?: ChangeSource,
  ): boolean => {
    if (compact.value) {
      if (!drawerLayout || next === drawerOpen.value) return false;
      return commitDrawer(next, createChangeDetails(reason, event, source));
    }
    if (collapsible.value === "none" || next === inlineOpen.value) return false;
    // A controlled provider with no handler cannot change.
    if (open !== undefined && !onOpenChange) return false;
    const details = createChangeDetails(reason, event, source);
    onOpenChange?.(next, details);
    if (details.canceled) return false;
    if (open === undefined) local.value = next;
    return true;
  };
  const isOpen = () => (compact.value ? drawerOpen.value : inlineOpen.value);
  const toggle = (reason: SidebarOpenChangeReason, event?: Event, source?: ChangeSource) =>
    request(!isOpen(), reason, event, source);

  const triggerLabel = derived(() => unwrap(labels)?.trigger ?? "Toggle sidebar");
  const shell: SidebarShell = {
    state,
    drawerLayout,
    presented,
    triggerLabel,
    collapsible,
    collapsed,
    asideId: signal<string | undefined>(undefined),
    label: signal<string | undefined>(undefined),
    registerAside(element) {
      if (aside && aside !== element)
        throw new Error("A SidebarProvider holds one Sidebar; it received a second");
      aside = element;
      const document = element.ownerDocument;
      const onFocusIn = (event: FocusEvent) => {
        droppedFocus = element.contains(event.target as Node)
          ? (event.target as HTMLElement)
          : null;
      };
      const onPointerDown = (event: PointerEvent) => {
        if (!element.contains(event.target as Node)) droppedFocus = null;
      };
      document.addEventListener("focusin", onFocusIn, true);
      document.addEventListener("pointerdown", onPointerDown, true);
      return () => {
        document.removeEventListener("focusin", onFocusIn, true);
        document.removeEventListener("pointerdown", onPointerDown, true);
        droppedFocus = null;
        restore();
        if (aside === element) aside = null;
      };
    },
    registerTrigger(element) {
      triggers.add(element);
      return () => {
        triggers.delete(element);
        if (lastTrigger === element) lastTrigger = null;
      };
    },
    request,
    pressTrigger(trigger, event) {
      lastTrigger = trigger;
      return toggle("trigger-press", event);
    },
    itemPress(event) {
      if (compact.value && drawerLayout && drawerOpen.value) request(false, "item-press", event);
    },
  };

  const setCompact = (next: boolean) => {
    if (compact.value === next) return;
    const focused = asideHasFocus();
    compact.value = next;
    place();
    if (next) {
      // Focus inside the inline sidebar would be lost when the sidebar leaves the layout.
      if (focused) visibleTrigger()?.focus({ preventScroll: true });
      return;
    }
    // The aside is back in the layout, so closing the drawer cannot take its focus. The dialog
    // closes in the next update flush, and the native close would hand focus to the trigger, so
    // the sidebar's own element takes it back once that has run.
    if (drawerOpen.value) drawerOpen.value = false;
    if (!focused) return;
    queueMicrotask(() => {
      if (focused.isConnected && !focused.closest("[hidden], [inert]"))
        focused.focus({ preventScroll: true });
      else visibleTrigger()?.focus({ preventScroll: true });
    });
  };

  const unbindController = sidebarProviderController.bind(controller, {
    isOpen,
    isCompact: () => compact.value,
    isDrawerOpen: () => drawerOpen.value,
    open: (options) => request(true, options?.reason ?? "imperative", options?.event),
    close: (options) => request(false, options?.reason ?? "imperative", options?.event),
    toggle: (options) => toggle(options?.reason ?? "imperative", options?.event),
  });
  context.onCleanup(() => {
    restore();
    unbindController();
  });

  const root: Props = {
    ...props,
    ref: [
      composePartRef(context.parts.root),
      ref,
      (element: HTMLElement) => {
        const revoke = bindAgentActions(element, context.parts.root, {
          open: () => request(true, "imperative", undefined, "agent"),
          close: () => request(false, "imperative", undefined, "agent"),
          toggle: () => toggle("imperative", undefined, "agent"),
        });
        const view = element.ownerDocument.defaultView;
        const observer = view?.ResizeObserver
          ? new view.ResizeObserver((entries) => {
              const width = entries.at(-1)?.contentRect.width ?? element.clientWidth;
              const below =
                parseFloat(
                  view.getComputedStyle(element).getPropertyValue(sidebarCompactBelow.property),
                ) || sidebarCompactBelow.fallback;
              setCompact(width < below);
            })
          : undefined;
        observer?.observe(element);
        return () => {
          revoke?.();
          observer?.disconnect();
        };
      },
    ],
    children: [
      <sidebarShellContext.Provider value={shell}>{children}</sidebarShellContext.Provider>,
      drawerLayout ? (
        <Drawer
          open={drawerOpen}
          style={{ display: "contents" }}
          onOpenChange={(next, details) => {
            // The engine closes the drawer on Escape, an outside press or a native close.
            if (!compact.value) details.cancel();
            else commitDrawer(next, details);
          }}
        >
          <DrawerContent
            keepMounted
            aria-label={shell.label}
            finalFocus={returnTarget}
            ref={(element: HTMLElement) => {
              drawer = element;
              return () => {
                if (drawer === element) drawer = null;
              };
            }}
          />
        </Drawer>
      ) : null,
    ],
  };
  return render ? render(root, state) : <div {...root} />;
}
SidebarProvider.meta = {
  name: "sidebar-provider",
  parts: ["root"],
  agent: ["open", "close", "toggle"],
} as const;

export interface SidebarInsetProps extends Props {
  /** Fixed for the mount. Receives the bindings and the provider's shell state. */
  render?: (props: Props, state: SidebarProviderState) => Child;
  className?: Props["className"];
}

/**
 * The main region beside the sidebar. It renders `main` by default and usually holds a
 * `PageFrame`; its children stack in a column, so a narrow navigation bar can follow the content.
 */
export function SidebarInset(
  { render, children, ref, ...props }: SidebarInsetProps,
  context: Context<typeof SidebarInset>,
) {
  const shell = useSidebarShell();
  if (!shell) throw new Error("SidebarInset must be rendered inside SidebarProvider");
  const bindings: Props = {
    ...props,
    children,
    ref: [composePartRef(context.parts.root), ref],
  };
  attachPartAttributes(bindings);
  return render ? render(bindings, shell.state) : <main {...bindings} />;
}
SidebarInset.meta = { name: "sidebar-inset", parts: ["root"] } as const;

export interface SidebarTriggerProps extends Props {
  /** A chord such as `mod+b`, fixed for the mount. Off by default. */
  shortcut?: string;
  /** Fixed for the mount. Receives the bindings and the provider's shell state. */
  render?: (props: Props, state: SidebarProviderState) => Child;
  className?: Props["className"];
}

/**
 * A button that toggles the sidebar in its current presentation: the inline sidebar when the
 * shell is wide, the drawer when it is compact. With no children it shows a panel icon and takes
 * its name from the provider's `labels`.
 * @keyboard Enter, Space | Toggle the sidebar.
 * @keyboard Configured shortcut | Toggle the sidebar with the `shortcut` chord.
 */
export function SidebarTrigger(
  { shortcut, render, children, ref, ...props }: SidebarTriggerProps,
  context: Context<typeof SidebarTrigger>,
) {
  const shell = useSidebarShell();
  if (!shell) throw new Error("SidebarTrigger must be rendered inside SidebarProvider");
  const expanded = derived(() =>
    shell.state.compact.value ? shell.state.drawerOpen.value : shell.state.open.value,
  );
  const named =
    children !== undefined || props["aria-label"] !== undefined || props["aria-labelledby"];
  const bindings: Props = {
    ...props,
    "aria-label": named ? props["aria-label"] : shell.triggerLabel,
    "aria-controls": deferStaticAttribute(shell.asideId),
    "aria-expanded": derived(() => String(expanded.value)),
    "aria-haspopup": derived(() =>
      shell.drawerLayout && shell.state.compact.value ? "dialog" : undefined,
    ),
    "data-open": derived(() => (expanded.value ? "" : undefined)),
    ref: [
      composePartRef(context.parts.root),
      ref,
      (element: HTMLElement) => {
        const releaseTrigger = shell.registerTrigger(element);
        const releaseShortcut = registerElementShortcut(element, shortcut, () =>
          shortcutLayerPriority(element),
        );
        return () => {
          releaseShortcut();
          releaseTrigger();
        };
      },
    ],
    onClick: (event: MouseEvent) => {
      if (typeof props.onClick === "function") props.onClick(event);
      if (!event.defaultPrevented && event.currentTarget instanceof HTMLElement)
        shell.pressTrigger(event.currentTarget, shortcutOrigin(event));
    },
  };
  attachPartAttributes(bindings);
  if (render) return render({ ...bindings, children }, shell.state);
  return (
    <Button {...bindings} variant="quiet" size="icon">
      {children ?? <PanelLeftIcon />}
    </Button>
  );
}
SidebarTrigger.meta = { name: "sidebar-trigger", parts: ["root"] } as const;
