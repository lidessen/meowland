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
  mapSignal,
  signal,
  isSignal,
  unwrap,
  type MaybeSignal,
  type Signal,
  type WritableSignal,
} from "meowjsx/signal";
import { deferStaticAttribute } from "meowjsx/web";
import { bindAgentActions } from "../internal/agent-actions";
import { createPopup } from "../internal/popup";
import {
  createChangeDetails,
  type ChangeDetails,
  type PopupChangeReason,
} from "../shared/change-details";
import { elementId } from "../shared/element-id";

export type PopoverOpenChangeReason = PopupChangeReason;
export type PopoverPresentation = "popup" | "sheet" | "auto";
export type PopoverAnchor =
  | Element
  | DOMRect
  | { x: number; y: number }
  | (() => Element | DOMRect | { x: number; y: number } | null);
export interface PopoverResult {
  reason: PopoverOpenChangeReason | "abort" | "unmount";
  source: ChangeDetails<PopoverOpenChangeReason>["source"];
  returnValue?: unknown;
}
export interface PopoverController {
  open(options?: {
    payload?: unknown;
    anchor?: PopoverAnchor;
    signal?: AbortSignal;
  }): Promise<PopoverResult>;
  close(returnValue?: unknown): boolean;
  toggle(): boolean;
  setOpen(value: boolean, options?: { reason?: PopoverOpenChangeReason; event?: Event }): boolean;
  isOpen(): boolean;
}
interface ControllerBinding {
  open(options?: {
    payload?: unknown;
    anchor?: PopoverAnchor;
    signal?: AbortSignal;
  }): Promise<PopoverResult>;
  setOpen(
    value: boolean,
    options?: { reason?: PopoverOpenChangeReason; event?: Event },
    returnValue?: unknown,
  ): boolean;
  isOpen(): boolean;
}
const controllerBindings = new WeakMap<PopoverController, ControllerBinding>();
export function createPopoverController(): PopoverController {
  const controller: PopoverController = {
    open: (options) =>
      controllerBindings.get(controller)?.open(options) ??
      Promise.resolve({ reason: "unmount", source: "programmatic" }),
    close: (returnValue) =>
      controllerBindings.get(controller)?.setOpen(false, undefined, returnValue) ?? false,
    toggle: () => {
      const binding = controllerBindings.get(controller);
      return binding ? binding.setOpen(!binding.isOpen()) : false;
    },
    setOpen: (value, options) =>
      controllerBindings.get(controller)?.setOpen(value, options) ?? false,
    isOpen: () => controllerBindings.get(controller)?.isOpen() ?? false,
  };
  return controller;
}
export interface PopoverProps extends Props {
  /** These v1 props are replaced by parts and content positioning. */
  role?: never;
  trigger?: never;
  triggerId?: never;
  labelledBy?: never;
  placement?: never;
  align?: never;
  matchTriggerWidth?: never;
  anchorRect?: never;
  anchorElement?: never;
  id?: string;
  open?: MaybeSignal<boolean>;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails<PopoverOpenChangeReason>) => void;
  dismissible?: MaybeSignal<boolean>;
  onDismissAttempt?: (attempt: { reason: PopoverOpenChangeReason; event: Event }) => void;
  presentation?: MaybeSignal<PopoverPresentation>;
  modal?: MaybeSignal<boolean | "trap-focus">;
  controller?: PopoverController;
  render?: (props: Props, state: PopoverPartState) => Child;
}
export interface PopoverTriggerState {
  readonly open: Signal<boolean>;
}
export interface PopoverContentState {
  readonly open: Signal<boolean>;
  readonly presentation: Signal<"popup" | "sheet">;
  readonly payload: Signal<unknown>;
}
export interface PopoverPartState {
  readonly open: Signal<boolean>;
}
export interface PopoverPartProps extends Props {
  render?: (props: Props, state: PopoverPartState) => Child;
}
interface PopoverScope {
  id: string;
  state: Signal<boolean>;
  parts: Context<typeof Popover>["parts"];
  contentId: WritableSignal<string>;
  titleId: WritableSignal<string | undefined>;
  descriptionId: WritableSignal<string | undefined>;
  anchor: HTMLElement | null;
  root: HTMLElement | null;
  surface: HTMLElement | null;
  presentation: Signal<"popup" | "sheet">;
  payload: Signal<unknown>;
  isModal: Signal<boolean>;
  present: Signal<boolean>;
  ending: Signal<boolean>;
  imperativeAnchor?: PopoverAnchor;
  observeAnchor(element: HTMLElement): () => void;
  request(
    next: boolean,
    reason: PopoverOpenChangeReason,
    event?: Event,
    returnValue?: unknown,
    source?: "agent",
  ): boolean;
  attach(element: HTMLElement): () => void;
  configure(settings: {
    side?: "top" | "bottom" | "left" | "right";
    align?: "start" | "center" | "end";
    sideOffset?: number;
    alignOffset?: number;
    collisionPadding?: number;
    onKeyDown?: (event: KeyboardEvent) => void;
    anchorRect?: () => DOMRect;
    anchorElement?: () => HTMLElement | null;
    initialFocus?: () => HTMLElement | null;
    finalFocus?: () => HTMLElement | null;
  }): void;
  sync(): void;
}
const scopeContext = createContext<PopoverScope | undefined>(undefined);
function exitDuration(element: HTMLElement): number {
  const view = element.ownerDocument.defaultView;
  if (!view || view.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return 0;
  // Force style calculation before reading the finite animations on the closing surface.
  void view.getComputedStyle(element).animationName;
  if (typeof element.getAnimations !== "function") return 0;
  return Math.max(
    0,
    ...element.getAnimations().flatMap((animation) => {
      const end = animation.effect?.getComputedTiming().endTime;
      const now = animation.currentTime;
      return typeof end === "number" && Number.isFinite(end) && typeof now === "number"
        ? [Math.max(0, end - now)]
        : [];
    }),
  );
}
function usePopover(): PopoverScope {
  const scope = useContext(scopeContext);
  if (!scope) throw new Error("Popover parts must be rendered inside Popover");
  return scope;
}

/** A non-modal popup by default. State remains mounted when keepMounted is requested. */
export function Popover(
  {
    id = elementId("popover"),
    open,
    defaultOpen,
    onOpenChange,
    dismissible = true,
    onDismissAttempt,
    presentation = "popup",
    modal,
    controller,
    render,
    children,
    ref,
    ...props
  }: PopoverProps,
  context: Context<typeof Popover>,
) {
  const nodeEnv = (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env
    ?.NODE_ENV;
  if (nodeEnv !== "production" && open !== undefined && defaultOpen !== undefined)
    console.warn("Popover received both open and defaultOpen; open owns the state.");
  const local = signal(defaultOpen ?? false);
  const current = open === undefined ? local : open;
  const state = derived(() => unwrap(current));
  const effectivePresentation = signal<"popup" | "sheet">(
    unwrap(presentation) === "sheet" ? "sheet" : "popup",
  );
  const present = signal(unwrap(current));
  const ending = signal(false);
  const isModal = derived(() => unwrap(modal) === true);
  const payload = signal<unknown>(undefined);
  let pending: ((result: PopoverResult) => void) | undefined;
  let pendingCleanup = () => {};
  let returnValue: unknown;
  let requestedClose: PopoverResult | undefined;
  let refreshPresentation = () => {
    const requested = unwrap(presentation);
    if (requested !== "auto")
      effectivePresentation.value = requested === "sheet" ? "sheet" : "popup";
    else if (scope.root) {
      effectivePresentation.value =
        scope.root.ownerDocument.documentElement.clientWidth <= 480 ? "sheet" : "popup";
    }
    popup.sync();
  };
  const finish = (result: PopoverResult) => {
    const resolve = pending;
    pending = undefined;
    pendingCleanup();
    pendingCleanup = () => {};
    resolve?.(result);
  };
  const scope: PopoverScope = {
    id,
    state,
    parts: context.parts,
    anchor: null,
    root: null,
    surface: null,
    presentation: effectivePresentation,
    payload,
    isModal,
    present,
    ending,
    contentId: signal(id),
    titleId: signal<string | undefined>(undefined),
    descriptionId: signal<string | undefined>(undefined),
    request(next, reason, event, result, source) {
      if (next === unwrap(current)) return false;
      if (next && reason === "trigger-press") scope.imperativeAnchor = undefined;
      if (
        !next &&
        (reason === "escape-key" || reason === "outside-press" || reason === "focus-out")
      ) {
        if (event) onDismissAttempt?.({ reason, event });
        if (!unwrap(dismissible)) return false;
      }
      if (open !== undefined && !onOpenChange) return false;
      const details = createChangeDetails(reason, event, source);
      onOpenChange?.(next, details);
      if (details.canceled) return false;
      returnValue = result;
      if (!next) requestedClose = { reason, source: details.source, returnValue };
      if (open === undefined) local.value = next;
      if (!unwrap(current)) {
        ending.value = true;
        if (!scope.surface?.isConnected) {
          ending.value = false;
          present.value = false;
        }
      } else {
        ending.value = false;
        present.value = true;
      }
      popup.sync();
      if (!next && !unwrap(current)) {
        finish(requestedClose!);
        requestedClose = undefined;
      }
      return true;
    },
    attach: (element) => {
      scope.surface = element;
      const detach = popup.attach(element);
      return () => {
        detach();
        if (scope.surface === element) scope.surface = null;
      };
    },
    configure: (settings) => popup.configure(settings),
    observeAnchor(element) {
      scope.anchor = element;
      const doc = element.ownerDocument;
      const win = doc.defaultView;
      let container: Element | null = null;
      let observer: ResizeObserver | undefined;
      let active = true;
      const update = () => {
        const requested = unwrap(presentation);
        if (requested === "auto") {
          const style = container && win ? win.getComputedStyle(container) : undefined;
          const width = container
            ? container.clientWidth -
              parseFloat(style?.paddingLeft || "0") -
              parseFloat(style?.paddingRight || "0")
            : doc.documentElement.clientWidth;
          effectivePresentation.value = width <= 480 ? "sheet" : "popup";
        } else effectivePresentation.value = requested === "sheet" ? "sheet" : "popup";
        popup.sync();
      };
      refreshPresentation = update;
      queueMicrotask(() => {
        if (!active || !element.isConnected) return;
        const elementRoot = element.getRootNode();
        let parent: Element | null =
          element.parentElement ??
          (win && elementRoot instanceof win.ShadowRoot ? elementRoot.host : null);
        while (parent && win) {
          if (win.getComputedStyle(parent).containerType !== "normal") {
            container = parent;
            break;
          }
          const root = parent.getRootNode();
          parent = parent.parentElement ?? (root instanceof win.ShadowRoot ? root.host : null);
        }
        observer = container && win?.ResizeObserver ? new win.ResizeObserver(update) : undefined;
        if (container) observer?.observe(container);
        else win?.addEventListener("resize", update);
        update();
      });
      return () => {
        active = false;
        observer?.disconnect();
        win?.removeEventListener("resize", update);
        if (scope.anchor === element) scope.anchor = null;
        if (refreshPresentation === update) refreshPresentation = () => {};
      };
    },
    sync: () => popup.sync(),
  };
  const popup = createPopup({
    getOpen: () => unwrap(current),
    anchor: () => scope.anchor ?? scope.root,
    presentation: () => effectivePresentation.value,
    modal: () => unwrap(modal) ?? (effectivePresentation.value === "sheet" ? "trap-focus" : false),
    requestClose: (reason, event) => scope.request(false, reason, event),
    exitDuration,
    onExitComplete: () => {
      if (!unwrap(current)) {
        ending.value = false;
        present.value = false;
      }
    },
  });
  const unsubscribe = state.subscribe((value) => {
    if (value) {
      ending.value = false;
      present.value = true;
    } else {
      ending.value = true;
      if (!scope.surface?.isConnected) {
        ending.value = false;
        present.value = false;
      }
    }
    popup.sync();
    if (!value && pending) {
      finish(requestedClose ?? { reason: "imperative", source: "programmatic", returnValue });
      requestedClose = undefined;
    }
  });
  const unsubscribePresentation = isSignal(presentation)
    ? presentation.subscribe(() => refreshPresentation())
    : () => {};
  const unsubscribeModal = isSignal(modal) ? modal.subscribe(() => popup.sync()) : () => {};
  let previousDefined = open === undefined ? false : unwrap(open) !== undefined;
  const unsubscribeOpenDiagnostic =
    isSignal(open) && nodeEnv !== "production"
      ? open.subscribe((value) => {
          const defined = value !== undefined;
          if (defined !== previousDefined)
            console.warn(
              "Popover open changed between defined and undefined; its owner cannot change during a mount.",
            );
          previousDefined = defined;
        })
      : () => {};
  if (controller)
    controllerBindings.set(controller, {
      isOpen: () => unwrap(current),
      setOpen: (next, options, result) =>
        scope.request(next, options?.reason ?? "imperative", options?.event, result),
      open(options) {
        if (pending) finish({ reason: "abort", source: "programmatic" });
        scope.imperativeAnchor = options?.anchor;
        if (unwrap(current)) popup.reanchor();
        if (options?.signal?.aborted)
          return Promise.resolve({ reason: "abort", source: "programmatic" });
        payload.value = options?.payload;
        return new Promise((resolve) => {
          pending = resolve;
          const abort = () => {
            finish({ reason: "abort", source: "programmatic" });
            scope.request(false, "imperative");
          };
          options?.signal?.addEventListener("abort", abort, { once: true });
          pendingCleanup = () => options?.signal?.removeEventListener("abort", abort);
          if (!unwrap(current) && !scope.request(true, "imperative"))
            finish({ reason: "imperative", source: "programmatic" });
        });
      },
    });
  context.onCleanup(() => {
    unsubscribe();
    unsubscribePresentation();
    unsubscribeModal();
    unsubscribeOpenDiagnostic();
    finish({ reason: "unmount", source: "programmatic" });
    if (controller) controllerBindings.delete(controller);
  });
  const bindings: Props = {
    ...props,
    "data-open": state,
    ref: [
      composePartRef(context.parts.root),
      ref,
      (element: HTMLElement) => {
        scope.root = element;
        const revoke = bindAgentActions(element, context.parts.root, {
          open(value) {
            if (!scope.request(true, "imperative", undefined, undefined, "agent")) return false;
            payload.value = value;
            return true;
          },
          close: (value) => scope.request(false, "imperative", undefined, value, "agent"),
          setOpen: (value) =>
            typeof value === "boolean" &&
            scope.request(value, "imperative", undefined, undefined, "agent"),
        });
        return () => {
          revoke?.();
          if (scope.root === element) scope.root = null;
        };
      },
    ],
    children: <scopeContext.Provider value={scope}>{children}</scopeContext.Provider>,
  };
  return render ? render(bindings, { open: state }) : <div {...bindings} />;
}
Popover.meta = {
  name: "popover",
  parts: ["root", "trigger", "content", "title", "description", "close"],
  agent: ["open", "close", "setOpen"],
} as const;

export interface PopoverTriggerProps extends Props {
  render?: (props: Props, state: PopoverTriggerState) => Child;
}
export function PopoverTrigger({ render, children, ref, ...props }: PopoverTriggerProps) {
  const scope = usePopover();
  let keyboard: KeyboardEvent | undefined;
  let keyAt = 0;
  const bindings: Props = {
    ...props,
    id: props.id ?? `${scope.id}-trigger`,
    "aria-controls": deferStaticAttribute(scope.contentId),
    "aria-expanded": mapSignal(scope.state, String),
    "aria-haspopup": "dialog",
    "data-open": mapSignal(scope.state, (value) => (value ? "" : undefined)),
    ref: [composePartRef(scope.parts.trigger), ref, scope.observeAnchor],
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key === "Enter" || event.key === " ") {
        keyboard = event;
        keyAt = Date.now();
      }
      if (typeof props.onKeyDown === "function") props.onKeyDown(event);
    },
    onClick: (event: MouseEvent) => {
      if (typeof props.onClick === "function") props.onClick(event);
      if (!event.defaultPrevented)
        scope.request(
          !scope.state.value,
          "trigger-press",
          event.detail === 0 && Date.now() - keyAt < 1000 ? (keyboard ?? event) : event,
        );
      keyboard = undefined;
    },
  };
  return render ? (
    render(bindings, { open: scope.state })
  ) : (
    <button {...bindings} type="button">
      {children}
    </button>
  );
}

export interface PopoverContentProps extends Props {
  role?: never;
  keepMounted?: boolean;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  sideOffset?: number;
  alignOffset?: number;
  collisionPadding?: number;
  anchor?: PopoverAnchor;
  initialFocus?: HTMLElement | (() => HTMLElement | null);
  finalFocus?: HTMLElement | (() => HTMLElement | null);
  onKeyDown?: (event: KeyboardEvent) => void;
  render?: (props: Props, state: PopoverContentState) => Child;
}
export function PopoverContent({
  keepMounted = false,
  render,
  children,
  ref,
  side,
  align,
  sideOffset,
  alignOffset,
  collisionPadding,
  anchor,
  initialFocus,
  finalFocus,
  onKeyDown,
  ...props
}: PopoverContentProps) {
  const scope = usePopover();
  const contentId = typeof props.id === "string" ? props.id : scope.id;
  scope.contentId.value = contentId;
  const readAnchor = () => {
    const selected = scope.imperativeAnchor ?? anchor;
    return typeof selected === "function" ? selected() : selected;
  };
  scope.configure({
    side,
    align,
    sideOffset,
    alignOffset,
    collisionPadding,
    anchorRect: () => {
      const value = readAnchor();
      if (value && "getBoundingClientRect" in value) return value.getBoundingClientRect();
      if (!value && (scope.anchor ?? scope.root))
        return (scope.anchor ?? scope.root)!.getBoundingClientRect();
      const view = scope.root?.ownerDocument.defaultView;
      if (!view) throw new Error("Popover anchor is not attached to a document");
      return view.DOMRect.fromRect(value ?? {});
    },
    anchorElement: () => {
      const value = readAnchor();
      return value && "getBoundingClientRect" in value
        ? (value as HTMLElement)
        : (scope.anchor ?? scope.root);
    },
    initialFocus:
      initialFocus === undefined
        ? undefined
        : () => (typeof initialFocus === "function" ? initialFocus() : initialFocus),
    finalFocus:
      finalFocus === undefined
        ? undefined
        : () => (typeof finalFocus === "function" ? finalFocus() : finalFocus),
    onKeyDown: onKeyDown as ((event: KeyboardEvent) => void) | undefined,
  });
  const renderContent = () => {
    const bindings: Props = {
      "aria-labelledby": deferStaticAttribute(scope.titleId),
      "aria-describedby": deferStaticAttribute(scope.descriptionId),
      ...props,
      id: contentId,
      popover: "manual",
      role: "dialog",
      tabIndex: -1,
      "aria-modal": mapSignal(scope.isModal, (value) => (value ? "true" : undefined)),
      "data-modal": mapSignal(scope.isModal, (value) => (value ? "" : undefined)),
      onKeyDown: (event: KeyboardEvent) => {
        if (event.key !== "Escape" && typeof onKeyDown === "function") onKeyDown(event);
      },
      "data-open": mapSignal(scope.state, (value) => (value ? "" : undefined)),
      "data-closed": mapSignal(scope.state, (value) => (value ? undefined : "")),
      "data-ending-style": mapSignal(scope.ending, (value) => (value ? "" : undefined)),
      "data-presentation": scope.presentation,
      ref: [composePartRef(scope.parts.content), ref, scope.attach],
    };
    return render ? (
      render(bindings, {
        open: scope.state,
        payload: scope.payload,
        presentation: scope.presentation,
      })
    ) : (
      <div {...bindings}>{children}</div>
    );
  };
  return keepMounted
    ? renderContent()
    : mapSignal(scope.present, (visible) => (visible ? renderContent() : null));
}
export function PopoverTitle({ render, children, ref, ...props }: PopoverPartProps) {
  const scope = usePopover();
  const id = typeof props.id === "string" ? props.id : `${scope.id}-title`;
  scope.titleId.value = id;
  const bindings: Props = {
    ...props,
    id,
    ref: [
      composePartRef(scope.parts.title),
      ref,
      () => () => {
        if (scope.titleId.value === id) scope.titleId.value = undefined;
      },
    ],
  };
  return render ? render(bindings, { open: scope.state }) : <h2 {...bindings}>{children}</h2>;
}
export function PopoverDescription({ render, children, ref, ...props }: PopoverPartProps) {
  const scope = usePopover();
  const id = typeof props.id === "string" ? props.id : `${scope.id}-description`;
  scope.descriptionId.value = id;
  const bindings: Props = {
    ...props,
    id,
    ref: [
      composePartRef(scope.parts.description),
      ref,
      () => () => {
        if (scope.descriptionId.value === id) scope.descriptionId.value = undefined;
      },
    ],
  };
  return render ? render(bindings, { open: scope.state }) : <p {...bindings}>{children}</p>;
}
export function PopoverClose({ render, children, ref, ...props }: PopoverPartProps) {
  const scope = usePopover();
  const bindings: Props = {
    ...props,
    type: "button",
    ref: [composePartRef(scope.parts.close), ref],
    onClick: (event: MouseEvent) => {
      if (typeof props.onClick === "function") props.onClick(event);
      if (!event.defaultPrevented) scope.request(false, "close-press", event);
    },
  };
  return render ? (
    render(bindings, { open: scope.state })
  ) : (
    <button {...bindings}>{children ?? "Close"}</button>
  );
}
