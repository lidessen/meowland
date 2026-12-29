import { h, keyed, type Child, type LifecycleScope, type Props, type Runtime } from "meowjsx";
import { derived, signal, type Signal, type WritableSignal } from "meowjsx/signal";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "../components/alert-dialog";
import { createDialogController } from "../components/dialog";
import {
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastTitle,
  type ToastPriority,
} from "../components/toast";

export interface ConfirmOptions {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  signal?: AbortSignal;
}
export interface ConfirmResult {
  action: "confirm" | "cancel" | "abort" | "unmount";
}
export interface ToastOptions {
  title: string;
  description?: string;
  priority?: ToastPriority;
  /** Omitted means persistent. Timing starts only when the toast is visible. */
  duration?: number;
  action?: { label: string; onAction(): void | Promise<void> };
}
export interface ToastHandle {
  readonly id: string;
  close(): void;
}
export interface OverlayHostOptions {
  side?: "top" | "bottom";
  align?: "start" | "center" | "end";
  maxVisible?: number;
}
export interface OverlayHostController {
  readonly kind: "overlay-host";
  confirm(options: ConfirmOptions): Promise<ConfirmResult>;
  toast(options: ToastOptions): ToastHandle;
}
interface ConfirmEntry {
  id: string;
  options: ConfirmOptions;
  resolve(result: ConfirmResult): void;
  cleanup(): void;
  settled: boolean;
}
interface ToastEntry {
  id: string;
  options: ToastOptions;
  remaining?: number;
  timer?: ReturnType<typeof setTimeout>;
  started?: number;
  pauses: Set<string>;
  announced: boolean;
}
interface HostState {
  runtime?: Runtime;
  mounted: boolean;
  wasMounted: boolean;
  root?: HTMLElement;
  observer?: MutationObserver;
  next: number;
  maxVisible: number;
  side: "top" | "bottom";
  align: "start" | "center" | "end";
  confirmations: WritableSignal<readonly ConfirmEntry[]>;
  toasts: WritableSignal<readonly ToastEntry[]>;
  visible: Signal<readonly ToastEntry[]>;
  blocked: WritableSignal<boolean>;
  polite: WritableSignal<string>;
  assertive: WritableSignal<string>;
  settle(entry: ConfirmEntry, action: ConfirmResult["action"]): void;
  remove(entry: ToastEntry): void;
  pause(entry: ToastEntry, reason: string, paused: boolean): void;
  reconcile(): void;
}
const states = new WeakMap<OverlayHostController, HostState>();
function inside(node: Element, ancestor: Element): boolean {
  let current: Element | null = node;
  while (current) {
    if (current === ancestor) return true;
    const root = current.getRootNode();
    current = current.parentElement ?? ("host" in root ? (root as ShadowRoot).host : null);
  }
  return false;
}
function blockingModal(root: HTMLElement): boolean {
  const doc = root.ownerDocument;
  let current: Element | null = root;
  while (current) {
    if (current.hasAttribute("inert")) return true;
    const tree = current.getRootNode();
    current = current.parentElement ?? ("host" in tree ? (tree as ShadowRoot).host : null);
  }
  const hasModal = (container: Document | ShadowRoot): boolean => {
    for (const dialog of container.querySelectorAll("dialog[open]")) {
      if (dialog.matches(":modal") && !inside(root, dialog)) return true;
    }
    return false;
  };
  if (hasModal(doc)) return true;
  const rootNode = root.getRootNode();
  if (rootNode !== doc && "querySelectorAll" in rootNode && hasModal(rootNode as ShadowRoot))
    return true;
  // Detect native modal dialogs hosted inside open shadow roots via active focus ancestry.
  let active: Element | null = doc.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  while (active) {
    if (active.localName === "dialog" && active.matches(":modal") && !inside(root, active))
      return true;
    const tree = active.getRootNode();
    active = active.parentElement ?? ("host" in tree ? (tree as ShadowRoot).host : null);
  }
  return false;
}

/** Create one independently owned queue per application runtime. */
export function createOverlayHost(options: OverlayHostOptions = {}): OverlayHostController {
  let state!: HostState;
  const controller: OverlayHostController = {
    kind: "overlay-host",
    confirm(options) {
      if (options.signal?.aborted) return Promise.resolve({ action: "abort" });
      if (state.wasMounted && !state.mounted) return Promise.resolve({ action: "unmount" });
      return new Promise((resolve) => {
        const entry: ConfirmEntry = {
          id: `confirm-${++state.next}`,
          options,
          resolve,
          settled: false,
          cleanup: () => {},
        };
        const abort = () => state.settle(entry, "abort");
        options.signal?.addEventListener("abort", abort, { once: true });
        entry.cleanup = () => options.signal?.removeEventListener("abort", abort);
        state.confirmations.value = [...state.confirmations.value, entry];
      });
    },
    toast(options) {
      if (
        options.duration !== undefined &&
        (!Number.isFinite(options.duration) || options.duration < 0)
      )
        throw new RangeError("Toast duration must be a finite non-negative number");
      const entry: ToastEntry = {
        id: `toast-${++state.next}`,
        options,
        pauses: new Set(),
        announced: false,
        remaining: options.duration,
      };
      if (!state.wasMounted || state.mounted) {
        state.toasts.value = [...state.toasts.value, entry];
        state.reconcile();
      }
      return { id: entry.id, close: () => state.remove(entry) };
    },
  };
  const confirmations = signal<readonly ConfirmEntry[]>([]);
  const toasts = signal<readonly ToastEntry[]>([]);
  state = {
    mounted: false,
    wasMounted: false,
    next: 0,
    maxVisible: Number.isFinite(options.maxVisible)
      ? Math.max(1, Math.floor(options.maxVisible!))
      : 3,
    side: options.side ?? "bottom",
    align: options.align ?? "end",
    confirmations,
    toasts,
    visible: derived(() => toasts.value.slice(0, state.maxVisible)),
    blocked: signal(false),
    polite: signal(""),
    assertive: signal(""),
    settle(entry, action) {
      if (entry.settled) return;
      entry.settled = true;
      entry.cleanup();
      state.confirmations.value = state.confirmations.value.filter((item) => item !== entry);
      entry.resolve({ action });
    },
    remove(entry) {
      if (!state.toasts.value.includes(entry)) return;
      if (entry.timer !== undefined) clearTimeout(entry.timer);
      entry.timer = undefined;
      state.toasts.value = state.toasts.value.filter((item) => item !== entry);
      state.reconcile();
    },
    pause(entry, reason, paused) {
      if (paused) entry.pauses.add(reason);
      else entry.pauses.delete(reason);
      state.reconcile();
    },
    reconcile() {
      const blocked = !!state.root && blockingModal(state.root);
      state.blocked.value = blocked;
      const eligible = new Set(state.toasts.value.slice(0, state.maxVisible));
      for (const entry of state.toasts.value) {
        const canRun = state.mounted && !blocked && eligible.has(entry) && entry.pauses.size === 0;
        if (!canRun && entry.timer !== undefined) {
          clearTimeout(entry.timer);
          entry.timer = undefined;
          entry.remaining = Math.max(
            0,
            (entry.remaining ?? 0) - (Date.now() - (entry.started ?? Date.now())),
          );
        }
        if (canRun && !entry.announced) {
          entry.announced = true;
          const target = entry.options.priority === "high" ? state.assertive : state.polite;
          const message = [entry.options.title, entry.options.description]
            .filter(Boolean)
            .join(". ");
          target.value = "";
          queueMicrotask(() => {
            if (state.mounted && state.toasts.value.includes(entry)) target.value = message;
          });
        }
        if (canRun && entry.remaining !== undefined && entry.timer === undefined) {
          entry.started = Date.now();
          entry.timer = setTimeout(() => {
            entry.timer = undefined;
            state.remove(entry);
          }, entry.remaining);
        }
      }
    },
  };
  states.set(controller, state);
  return Object.freeze(controller);
}

function HostConfirmation(
  { entry, state }: { entry: ConfirmEntry; state: HostState },
  context: LifecycleScope,
) {
  const controller = createDialogController();
  let alive = true;
  context.onCleanup(() => {
    alive = false;
  });
  return (
    <AlertDialog
      defaultOpen
      controller={controller}
      ref={() => {
        queueMicrotask(() => {
          if (!alive || entry.settled) return;
          void controller.open().then((result) => {
            if (entry.settled) return;
            if (result.reason === "unmount") state.settle(entry, "unmount");
            else state.settle(entry, result.returnValue === "confirm" ? "confirm" : "cancel");
          });
        });
      }}
    >
      <AlertDialogContent>
        <AlertDialogTitle>{entry.options.title}</AlertDialogTitle>
        <AlertDialogDescription>{entry.options.description}</AlertDialogDescription>
        <AlertDialogCancel>{entry.options.cancelLabel ?? "Cancel"}</AlertDialogCancel>
        <AlertDialogAction>{entry.options.confirmLabel ?? "Confirm"}</AlertDialogAction>
      </AlertDialogContent>
    </AlertDialog>
  );
}
function HostToast({ entry, state }: { entry: ToastEntry; state: HostState }) {
  return (
    <Toast
      priority={entry.options.priority}
      onPointerEnter={() => state.pause(entry, "pointer", true)}
      onPointerLeave={() => state.pause(entry, "pointer", false)}
      onFocusIn={() => state.pause(entry, "focus", true)}
      onFocusOut={(event: FocusEvent) => {
        if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null))
          state.pause(entry, "focus", false);
      }}
    >
      <div>
        <ToastTitle>{entry.options.title}</ToastTitle>
        {entry.options.description ? (
          <ToastDescription>{entry.options.description}</ToastDescription>
        ) : null}
      </div>
      {entry.options.action ? (
        <ToastAction
          onAction={async () => {
            await entry.options.action!.onAction();
            state.remove(entry);
          }}
        >
          {entry.options.action.label}
        </ToastAction>
      ) : null}
      <ToastClose aria-label="Dismiss notification" onClick={() => state.remove(entry)}>
        ×
      </ToastClose>
    </Toast>
  );
}
export interface OverlayHostProps extends Props {
  host: OverlayHostController;
  children?: Child;
}
/** Mount the host in one runtime. Pending confirmations settle when it unmounts. */
export function OverlayHost(
  { host, children, ref, ...props }: OverlayHostProps,
  context: LifecycleScope,
) {
  const state = states.get(host);
  if (!state) throw new Error("OverlayHost needs a host from createOverlayHost");
  const active = derived(() => state.confirmations.value.slice(0, 1));
  const invisible = {
    position: "absolute",
    width: "1px",
    height: "1px",
    overflow: "hidden",
    clipPath: "inset(50%)",
  };
  return (
    <div
      {...props}
      data-overlay-host=""
      ref={[
        ref,
        (element: HTMLElement) => {
          if (state.runtime && (state.runtime !== context.runtime || state.mounted))
            throw new Error("An overlay host may only be mounted once in its owning runtime");
          state.runtime = context.runtime;
          state.mounted = true;
          state.wasMounted = true;
          state.root = element;
          const view = element.ownerDocument.defaultView;
          state.observer = view?.MutationObserver
            ? new view.MutationObserver((records) => {
                if (
                  records.some(
                    (record) =>
                      record.type === "attributes" ||
                      [...record.addedNodes, ...record.removedNodes].some(
                        (node) =>
                          node instanceof view.Element &&
                          (node.matches("dialog[open], [inert]") ||
                            !!node.querySelector("dialog[open], [inert]")),
                      ),
                  )
                )
                  state.reconcile();
              })
            : undefined;
          state.observer?.observe(element.ownerDocument, {
            attributes: true,
            attributeFilter: ["open", "inert"],
            childList: true,
            subtree: true,
          });
          const check = () => state.reconcile();
          element.ownerDocument.addEventListener("focusin", check, true);
          queueMicrotask(check);
          return () => {
            state.mounted = false;
            state.observer?.disconnect();
            state.observer = undefined;
            element.ownerDocument.removeEventListener("focusin", check, true);
            for (const entry of state.confirmations.value) state.settle(entry, "unmount");
            for (const entry of state.toasts.value) state.remove(entry);
            state.root = undefined;
          };
        },
      ]}
    >
      {children}
      <div role="status" aria-live="polite" aria-atomic="true" style={invisible}>
        {state.polite}
      </div>
      <div role="alert" aria-live="assertive" aria-atomic="true" style={invisible}>
        {state.assertive}
      </div>
      <ToastRegion side={state.side} align={state.align} hidden={state.blocked}>
        {keyed(
          state.visible,
          (entry) => entry.id,
          (entry) => (
            <HostToast entry={entry.value} state={state} />
          ),
        )}
      </ToastRegion>
      {keyed(
        active,
        (entry) => entry.id,
        (entry) => (
          <HostConfirmation entry={entry.value} state={state} />
        ),
      )}
    </div>
  );
}
