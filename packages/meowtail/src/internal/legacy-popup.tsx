import { h, type Child, type Props, type Context } from "meowjsx";
import { derived, isSignal, signal, unwrap, type MaybeSignal } from "meowjsx/signal";
import { createPopup } from "./popup";
import { elementByIdInRoot } from "../shared/dom-root";
import { elementId } from "../shared/element-id";

export interface LegacyPopupTriggerBindings {
  id: string;
  "aria-controls": string;
  "aria-expanded": MaybeSignal<string>;
  onClick: (event: MouseEvent) => void;
}
export interface LegacyPopupProps extends Props {
  id?: string;
  triggerId?: string;
  trigger: (bindings: LegacyPopupTriggerBindings) => Child;
  open?: MaybeSignal<boolean>;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  matchTriggerWidth?: boolean;
  align?: "start" | "end";
  placement?: "top" | "bottom" | "right";
  anchorRect?: () => DOMRect;
  anchorElement?: () => HTMLElement | null;
  role?: string;
  labelledBy?: string;
  onKeyDown?: (event: KeyboardEvent) => void;
  className?: Props["className"];
}

/** Internal adapter for families that have not yet migrated their public API. */
export function LegacyPopup(
  {
    id = elementId("popover"),
    triggerId = `${id}-trigger`,
    trigger,
    open,
    defaultOpen = false,
    onOpenChange,
    matchTriggerWidth = false,
    align = "start",
    placement = "bottom",
    anchorRect,
    anchorElement,
    role,
    labelledBy,
    onKeyDown,
    children,
    className,
  }: LegacyPopupProps,
  context: Context<typeof LegacyPopup>,
) {
  const local = signal(defaultOpen);
  const state = open !== undefined ? open : local;
  const expanded = derived(() => String(unwrap(state)));
  let anchor: HTMLElement | null = null;
  let panel: HTMLElement | null = null;
  const request = (next: boolean, returnFocus = true) => {
    if (!returnFocus) popup.skipFocusReturn();
    if (open === undefined) local.value = next;
    onOpenChange?.(next);
    popup.sync();
  };
  const popup = createPopup({
    getOpen: () => unwrap(state),
    anchor: () => anchor ?? (panel ? elementByIdInRoot(panel, triggerId) : null),
    anchorRect,
    anchorElement,
    side: placement,
    align,
    matchTriggerWidth,
    onKeyDown,
    requestClose: (reason) => request(false, reason === "escape-key"),
  });
  context.onCleanup(isSignal(state) ? state.subscribe(popup.sync) : () => {});
  const bindings: LegacyPopupTriggerBindings = {
    id: triggerId,
    "aria-controls": id,
    "aria-expanded": expanded,
    onClick: (event) => {
      anchor = event.currentTarget as HTMLElement;
      request(!unwrap(state));
    },
  };
  return (
    <div className={className} ref={context.parts.root}>
      {trigger(bindings)}
      <div
        id={id}
        popover="manual"
        role={role}
        aria-labelledby={labelledBy}
        data-popover-panel=""
        tabIndex={-1}
        onKeyDown={(event: KeyboardEvent) => {
          if (event.key !== "Escape") onKeyDown?.(event);
        }}
        ref={[
          context.parts.panel,
          (element: HTMLElement) => {
            panel = element;
            const detach = popup.attach(element);
            return () => {
              detach();
              panel = null;
            };
          },
        ]}
      >
        {children}
      </div>
    </div>
  );
}
LegacyPopup.meta = { name: "legacy-popup", parts: ["root", "panel"] } as const;
