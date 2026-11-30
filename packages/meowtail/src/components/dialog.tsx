import { registerElementShortcut, shortcutOrigin } from "../internal/shortcuts";
import { shortcutLayerPriority } from "../internal/popup";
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
  mapSignal,
  signal,
  unwrap,
  type MaybeSignal,
  type Signal,
  type WritableSignal,
} from "meowjsx/signal";
import { deferStaticAttribute } from "meowjsx/web";
import { createPopup } from "../internal/popup";
import { bindAgentActions } from "../internal/agent-actions";
import { dialogAgentOwner } from "../internal/dialog-agent";
import {
  createChangeDetails,
  type ChangeDetails,
  type PopupChangeReason,
} from "../shared/change-details";
import { elementId } from "../shared/element-id";
import { activeElementInRoot } from "../shared/dom-root";
import { sectionLevelContext } from "./heading-level";

export type DialogOpenChangeReason = PopupChangeReason;
export interface DialogResult {
  reason: DialogOpenChangeReason | "abort" | "unmount";
  source: ChangeDetails<DialogOpenChangeReason>["source"];
  returnValue?: unknown;
}
export interface DialogController {
  open(options?: {
    payload?: unknown;
    anchor?: HTMLElement;
    signal?: AbortSignal;
  }): Promise<DialogResult>;
  close(
    returnValue?: unknown,
    options?: { reason?: DialogOpenChangeReason; event?: Event },
  ): boolean;
  toggle(): boolean;
  setOpen(value: boolean, options?: { reason?: DialogOpenChangeReason; event?: Event }): boolean;
  isOpen(): boolean;
}
interface ControllerBinding {
  open(options?: {
    payload?: unknown;
    anchor?: HTMLElement;
    signal?: AbortSignal;
  }): Promise<DialogResult>;
  setOpen(
    value: boolean,
    options?: { reason?: DialogOpenChangeReason; event?: Event },
    result?: unknown,
  ): boolean;
  isOpen(): boolean;
}
const bindings = new WeakMap<DialogController, ControllerBinding>();
export function createDialogController(): DialogController {
  const controller: DialogController = {
    open: (options) =>
      bindings.get(controller)?.open(options) ??
      Promise.resolve({ reason: "unmount", source: "programmatic" }),
    close: (value, options) => bindings.get(controller)?.setOpen(false, options, value) ?? false,
    toggle: () => {
      const bound = bindings.get(controller);
      return bound ? bound.setOpen(!bound.isOpen()) : false;
    },
    setOpen: (value, options) => bindings.get(controller)?.setOpen(value, options) ?? false,
    isOpen: () => bindings.get(controller)?.isOpen() ?? false,
  };
  return controller;
}
export interface DialogPartState {
  readonly open: Signal<boolean>;
}
export interface DialogProps extends Props {
  id?: string;
  open?: MaybeSignal<boolean>;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails<DialogOpenChangeReason>) => void;
  dismissible?: MaybeSignal<boolean>;
  onDismissAttempt?: (attempt: { reason: DialogOpenChangeReason; event: Event }) => void;
  modal?: MaybeSignal<boolean | "trap-focus">;
  controller?: DialogController;
  render?: (props: Props, state: DialogPartState) => Child;
  labelledBy?: never;
  describedBy?: never;
  role?: never;
}
interface DialogScope {
  getId(): string;
  state: Signal<boolean>;
  modal: Signal<boolean | "trap-focus">;
  present: Signal<boolean>;
  payload: Signal<unknown>;
  parts: Context<typeof Dialog>["parts"];
  contentId: WritableSignal<string | undefined>;
  titleId: WritableSignal<string | undefined>;
  descriptionId: WritableSignal<string | undefined>;
  root: HTMLElement | null;
  trigger: HTMLElement | null;
  opener: HTMLElement | null;
  surface: HTMLDialogElement | null;
  request(
    next: boolean,
    reason: DialogOpenChangeReason,
    event?: Event,
    result?: unknown,
    source?: "agent",
    preserveOpener?: boolean,
  ): boolean;
  attach(element: HTMLDialogElement): () => void;
  configure(settings: {
    initialFocus?: () => HTMLElement | null;
    finalFocus?: () => HTMLElement | null;
    onKeyDown?: (event: KeyboardEvent) => void;
  }): void;
}
const contextValue = createContext<DialogScope | undefined>(undefined);
function useDialog(): DialogScope {
  const scope = useContext(contextValue);
  if (!scope) throw new Error("Dialog parts must be rendered inside Dialog");
  return scope;
}

/** A native dialog with a modal default and controlled or local visibility. */
export function Dialog(
  {
    id,
    open,
    defaultOpen,
    onOpenChange,
    dismissible = true,
    onDismissAttempt,
    modal = true,
    controller,
    render,
    children,
    ref,
    ...props
  }: DialogProps,
  context: Context<typeof Dialog>,
) {
  const agentOwner = useContext(dialogAgentOwner) ?? context.parts.root;
  const environment = (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env
    ?.NODE_ENV;
  if (environment !== "production" && open !== undefined && defaultOpen !== undefined)
    console.warn("Dialog received both open and defaultOpen; open owns the state.");
  const local = signal(defaultOpen ?? false);
  const current = open === undefined ? local : open;
  const state = derived(() => unwrap(current));
  const modalState = derived(() => unwrap(modal));
  const present = signal(unwrap(current));
  const payload = signal<unknown>(undefined);
  let pending: ((result: DialogResult) => void) | undefined;
  let cleanupPending = () => {};
  let requestedClose: DialogResult | undefined;
  let generatedId = id;
  const finish = (result: DialogResult) => {
    const resolve = pending;
    pending = undefined;
    cleanupPending();
    cleanupPending = () => {};
    resolve?.(result);
  };
  const rememberOpener = () => {
    const root = scope.root;
    const focused = root ? activeElementInRoot(root) : null;
    if (
      root &&
      focused instanceof root.ownerDocument.defaultView!.HTMLElement &&
      focused !== root.ownerDocument.body &&
      focused !== root.ownerDocument.documentElement &&
      !scope.surface?.contains(focused)
    )
      scope.opener = focused as HTMLElement;
  };
  const scope: DialogScope = {
    getId: () => (generatedId ??= elementId("dialog")),
    state,
    modal: modalState,
    present,
    payload,
    parts: context.parts,
    contentId: signal<string | undefined>(id),
    titleId: signal<string | undefined>(undefined),
    descriptionId: signal<string | undefined>(undefined),
    root: null,
    trigger: null,
    opener: null,
    surface: null,
    request(next, reason, event, value, source, preserveOpener) {
      if (next === unwrap(current)) return false;
      if (!next && (reason === "escape-key" || reason === "outside-press")) {
        if (event) onDismissAttempt?.({ reason, event });
        if (!unwrap(dismissible)) return false;
      }
      if (open !== undefined && !onOpenChange) return false;
      const details = createChangeDetails(reason, event, source);
      onOpenChange?.(next, details);
      if (details.canceled) return false;
      if (next) {
        if (reason === "trigger-press" && scope.trigger) scope.opener = scope.trigger;
        else if (!preserveOpener) rememberOpener();
        if (scope.surface) scope.surface.returnValue = "";
      } else {
        requestedClose = { reason, source: details.source, returnValue: value };
        if (scope.surface && typeof value === "string") scope.surface.returnValue = value;
      }
      if (open === undefined) local.value = next;
      if (unwrap(current)) present.value = true;
      else if (!scope.surface?.isConnected) present.value = false;
      popup.sync();
      if (!next && !unwrap(current)) {
        finish(requestedClose!);
        requestedClose = undefined;
      }
      return true;
    },
    attach(element) {
      scope.surface = element;
      if (unwrap(current) && !scope.opener) rememberOpener();
      const detach = popup.attach(element);
      return () => {
        detach();
        if (scope.surface === element) scope.surface = null;
      };
    },
    configure: (settings) => popup.configure(settings),
  };
  const popup = createPopup({
    target: "dialog",
    getOpen: () => unwrap(current),
    anchor: () => scope.opener ?? scope.trigger ?? scope.root,
    modal: () => unwrap(modal),
    requestClose: (reason, event) => scope.request(false, reason, event),
    onNativeClose: (event, value) => scope.request(false, "native-close", event, value),
    onNativeSubmit: (event, value) => scope.request(false, "form-submit", event, value),
    onExitComplete: () => {
      if (!unwrap(current)) present.value = false;
    },
  });
  const stopOpen = state.subscribe((value) => {
    if (value) {
      if (!scope.opener) rememberOpener();
      present.value = true;
    } else if (!scope.surface?.isConnected) present.value = false;
    popup.sync();
    if (!value) scope.opener = null;
    if (!value && pending) {
      finish(requestedClose ?? { reason: "imperative", source: "programmatic" });
      requestedClose = undefined;
    }
  });
  const stopModal = isSignal(modal) ? modal.subscribe(() => popup.sync()) : () => {};
  if (controller)
    bindings.set(controller, {
      isOpen: () => unwrap(current),
      setOpen: (value, options, result) =>
        scope.request(value, options?.reason ?? "imperative", options?.event, result),
      open(options) {
        if (pending) finish({ reason: "abort", source: "programmatic" });
        if (options?.signal?.aborted)
          return Promise.resolve({ reason: "abort", source: "programmatic" });
        if (options?.anchor) scope.opener = options.anchor;
        payload.value = options?.payload;
        return new Promise((resolve) => {
          pending = resolve;
          const abort = () => {
            finish({ reason: "abort", source: "programmatic" });
            scope.request(false, "imperative");
          };
          options?.signal?.addEventListener("abort", abort, { once: true });
          cleanupPending = () => options?.signal?.removeEventListener("abort", abort);
          if (
            !unwrap(current) &&
            !scope.request(
              true,
              "imperative",
              undefined,
              undefined,
              undefined,
              Boolean(options?.anchor),
            )
          ) {
            if (options?.anchor && scope.opener === options.anchor) scope.opener = null;
            finish({ reason: "imperative", source: "programmatic" });
          }
        });
      },
    });
  context.onCleanup(() => {
    stopOpen();
    stopModal();
    finish({ reason: "unmount", source: "programmatic" });
    if (controller) bindings.delete(controller);
  });
  const root: Props = {
    ...props,
    ref: [
      composePartRef(context.parts.root),
      ref,
      (element: HTMLElement) => {
        scope.root = element;
        const revoke = bindAgentActions(element, agentOwner, {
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
    children: (
      <dialogAgentOwner.Provider value={undefined}>
        <contextValue.Provider value={scope}>
          <sectionLevelContext.Provider value={2}>{children}</sectionLevelContext.Provider>
        </contextValue.Provider>
      </dialogAgentOwner.Provider>
    ),
  };
  return render ? render(root, { open: state }) : <div {...root} />;
}
Dialog.meta = {
  name: "dialog",
  parts: ["root", "trigger", "content", "title", "description", "close"],
  agent: ["open", "close", "setOpen"],
} as const;
export interface DialogPartProps extends Props {
  render?: (props: Props, state: DialogPartState) => Child;
}
export function DialogTrigger({
  render,
  children,
  ref,
  shortcut,
  ...props
}: DialogPartProps & { shortcut?: string }) {
  const scope = useDialog();
  scope.contentId.value ??= scope.getId();
  const root: Props = {
    ...props,
    children,
    "aria-controls": deferStaticAttribute(scope.contentId),
    "aria-haspopup": "dialog",
    "aria-expanded": mapSignal(scope.state, String),
    "data-open": mapSignal(scope.state, (value) => (value ? "" : undefined)),
    ref: [
      composePartRef(scope.parts.trigger),
      ref,
      (element: HTMLElement) => {
        scope.trigger = element;
        const releaseShortcut = registerElementShortcut(element, shortcut, () =>
          shortcutLayerPriority(element),
        );
        return () => {
          releaseShortcut();
          if (scope.trigger === element) scope.trigger = null;
        };
      },
    ],
    onClick: (event: MouseEvent) => {
      if (typeof props.onClick === "function") props.onClick(event);
      if (!event.defaultPrevented)
        scope.request(!scope.state.value, "trigger-press", shortcutOrigin(event));
    },
  };
  return render ? (
    render(root, { open: scope.state })
  ) : (
    <button {...root} type="button">
      {children}
    </button>
  );
}
export interface DialogContentProps extends DialogPartProps {
  keepMounted?: boolean;
  initialFocus?: HTMLElement | (() => HTMLElement | null);
  finalFocus?: HTMLElement | (() => HTMLElement | null);
  onKeyDown?: (event: KeyboardEvent) => void;
  role?: never;
}
export function DialogContent({
  render,
  children,
  ref,
  keepMounted = false,
  initialFocus,
  finalFocus,
  onKeyDown,
  ...props
}: DialogContentProps) {
  const scope = useDialog();
  if (typeof props.id === "string") scope.contentId.value = props.id;
  scope.configure({
    initialFocus:
      initialFocus === undefined
        ? undefined
        : () => (typeof initialFocus === "function" ? initialFocus() : initialFocus),
    finalFocus:
      finalFocus === undefined
        ? undefined
        : () => (typeof finalFocus === "function" ? finalFocus() : finalFocus),
    onKeyDown,
  });
  const content = () => {
    const bindings: Props = {
      "aria-labelledby": deferStaticAttribute(scope.titleId),
      "aria-describedby": deferStaticAttribute(scope.descriptionId),
      ...props,
      children,
      id: deferStaticAttribute(scope.contentId),
      "aria-modal": mapSignal(scope.modal, (value) => (value === true ? "true" : undefined)),
      "data-open": mapSignal(scope.state, (value) => (value ? "" : undefined)),
      "data-closed": mapSignal(scope.state, (value) => (value ? undefined : "")),
      ref: [composePartRef(scope.parts.content), ref, scope.attach],
      onKeyDown: (event: KeyboardEvent) => {
        if (event.key !== "Escape") onKeyDown?.(event);
      },
    };
    return render ? (
      render(bindings, { open: scope.state })
    ) : (
      <dialog {...bindings}>{children}</dialog>
    );
  };
  return keepMounted ? content() : mapSignal(scope.present, (shown) => (shown ? content() : null));
}
export function DialogTitle({ render, children, ref, ...props }: DialogPartProps) {
  const scope = useDialog();
  const id = typeof props.id === "string" ? props.id : `${scope.getId()}-title`;
  scope.titleId.value = id;
  const bindings: Props = {
    ...props,
    id,
    children,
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
export function DialogDescription({ render, children, ref, ...props }: DialogPartProps) {
  const scope = useDialog();
  const id = typeof props.id === "string" ? props.id : `${scope.getId()}-description`;
  scope.descriptionId.value = id;
  const bindings: Props = {
    ...props,
    id,
    children,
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
export function DialogClose({ render, children, ref, ...props }: DialogPartProps) {
  const scope = useDialog();
  const bindings: Props = {
    ...props,
    type: "button",
    children: children ?? "Close",
    ref: [composePartRef(scope.parts.close), ref],
    onClick: (event: MouseEvent) => {
      const value = unwrap(props.value);
      if (typeof props.onClick === "function") props.onClick(event);
      if (!event.defaultPrevented)
        scope.request(false, "close-press", event, typeof value === "string" ? value : undefined);
    },
  };
  return render ? (
    render(bindings, { open: scope.state })
  ) : (
    <button {...bindings}>{children ?? "Close"}</button>
  );
}

export { DialogPanel, type DialogPanelProps } from "./dialog-panel";
export { DialogHeader, type DialogHeaderProps } from "./dialog-header";
export { DialogActions, type DialogActionsProps } from "./dialog-actions";
