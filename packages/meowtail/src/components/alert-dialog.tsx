import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Context,
  type LifecycleScope,
  type Props,
} from "meowjsx";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogTitle,
  DialogDescription,
  DialogClose,
  createDialogController,
  type DialogController,
  type DialogLabels,
  type DialogProps,
  type DialogContentProps,
  type DialogPartProps,
  type DialogPartState,
} from "./dialog";
import { Button, type ButtonProps, type ButtonState } from "./button";
import { attachPartAttributes } from "../internal/part-attributes";
import { derived, unwrap, type MaybeSignal, type Signal } from "meowjsx/signal";

export interface AlertDialogLabels extends DialogLabels {
  /** Text of an `AlertDialogCancel` with no children. Defaults to "Cancel". */
  cancel?: string;
  /** Text of an `AlertDialogAction` with no children. Defaults to "Confirm". */
  confirm?: string;
}
export interface AlertDialogProps extends DialogProps {
  modal?: never;
  /** Live built-in copy for the dialog's parts. */
  labels?: MaybeSignal<AlertDialogLabels>;
}
export type AlertDialogController = DialogController;
export function createAlertDialogController(): AlertDialogController {
  return createDialogController();
}
export type AlertDialogTriggerState = DialogPartState;
export type AlertDialogContentState = DialogPartState;
export type AlertDialogTitleState = DialogPartState;
export type AlertDialogDescriptionState = DialogPartState;
export type AlertDialogCancelState = DialogPartState;
export type AlertDialogActionState = ButtonState;
interface AlertScope {
  parts: Context<typeof AlertDialog>["parts"];
  cancel: HTMLElement | null;
  labels: MaybeSignal<AlertDialogLabels> | undefined;
  controller: DialogController;
  open?: Signal<boolean>;
  generation: number;
}
const alertContext = createContext<AlertScope | undefined>(undefined);
function useAlert(): AlertScope {
  const scope = useContext(alertContext);
  if (!scope) throw new Error("AlertDialog parts must be rendered inside AlertDialog");
  return scope;
}

/**
 * A modal dialog requiring a response to an important message.
 * @keyboard Enter, Space | Activate the focused native trigger, cancel or action button.
 * @keyboard Escape | Request close of the topmost alert dialog when dismissal is enabled.
 * @keyboard Tab, Shift+Tab | Keep focus within the modal dialog.
 */
export function AlertDialog(
  { children, render, ref, onOpenChange, controller, labels, ...props }: AlertDialogProps,
  context: Context<typeof AlertDialog>,
) {
  const scope: AlertScope = {
    parts: context.parts,
    cancel: null,
    labels,
    controller: controller ?? createDialogController(),
    generation: 0,
  };
  let stopOpen = () => {};
  context.onCleanup(() => stopOpen());
  return (
    <Dialog
      {...props}
      labels={labels}
      controller={scope.controller}
      modal={true}
      onOpenChange={(next, details) => {
        if (!next && details.reason === "outside-press") {
          details.cancel();
          return;
        }
        onOpenChange?.(next, details);
      }}
      render={(bindings, state) => {
        scope.open = state.open;
        stopOpen = state.open.subscribe(() => {
          scope.generation++;
        });
        const root = { ...bindings, ref: [bindings.ref, composePartRef(scope.parts.root), ref] };
        attachPartAttributes(root);
        return render ? render(root, state) : <div {...root} />;
      }}
    >
      <alertContext.Provider value={scope}>{children}</alertContext.Provider>
    </Dialog>
  );
}
AlertDialog.meta = {
  name: "alert-dialog",
  parts: ["root", "trigger", "content", "title", "description", "cancel", "action"],
} as const;

function project(
  bindings: Props,
  part: Context<typeof AlertDialog>["parts"][keyof Context<typeof AlertDialog>["parts"]],
  ref?: Props["ref"],
): Props {
  return attachPartAttributes({ ...bindings, ref: [bindings.ref, composePartRef(part), ref] });
}
export function AlertDialogTrigger({ render, children, ref, ...props }: DialogPartProps) {
  const scope = useAlert();
  return (
    <DialogTrigger
      {...props}
      children={children}
      render={(bindings, state) => {
        const value = project(bindings, scope.parts.trigger, ref);
        return render ? (
          render(value, state)
        ) : (
          <button {...value} type="button">
            {children}
          </button>
        );
      }}
    />
  );
}
export function AlertDialogContent({
  render,
  children,
  ref,
  initialFocus,
  ...props
}: DialogContentProps) {
  const scope = useAlert();
  return (
    <DialogContent
      {...props}
      children={children}
      initialFocus={initialFocus ?? (() => scope.cancel)}
      render={(bindings, state) => {
        const value = { ...project(bindings, scope.parts.content, ref), role: "alertdialog" };
        return render ? render(value, state) : <dialog {...value}>{children}</dialog>;
      }}
    />
  );
}
function textPart(
  Part: typeof DialogTitle,
  name: "title" | "description",
  props: DialogPartProps,
  scope: AlertScope,
): Child {
  const { render, children, ref, ...rest } = props;
  return (
    <Part
      {...rest}
      children={children}
      render={(bindings: Props, state: DialogPartState) => {
        const value = project(bindings, scope.parts[name], ref);
        return render ? (
          render(value, state)
        ) : name === "title" ? (
          <h2 {...value}>{children}</h2>
        ) : (
          <p {...value}>{children}</p>
        );
      }}
    />
  );
}
export function AlertDialogTitle(props: DialogPartProps) {
  return textPart(DialogTitle, "title", props, useAlert());
}
export function AlertDialogDescription(props: DialogPartProps) {
  return textPart(DialogDescription, "description", props, useAlert());
}
export interface AlertDialogCancelProps extends DialogPartProps {
  /** Result returned when cancellation is activated. */
  value?: MaybeSignal<string>;
}
export interface AlertDialogActionProps extends ButtonProps {
  /** Result captured when this action is activated. */
  value?: MaybeSignal<string>;
}
export function AlertDialogCancel({ render, children, ref, ...props }: AlertDialogCancelProps) {
  const scope = useAlert();
  return (
    <DialogClose
      {...props}
      children={children ?? derived(() => unwrap(scope.labels)?.cancel ?? "Cancel")}
      value={props.value ?? "cancel"}
      render={(bindings, state) => {
        const value = project(bindings, scope.parts.cancel, [
          ref,
          (element: HTMLElement) => {
            scope.cancel = element;
            return () => {
              if (scope.cancel === element) scope.cancel = null;
            };
          },
        ]);
        return render ? render(value, state) : <button {...value} />;
      }}
    />
  );
}
export function AlertDialogAction(
  { render, children, ref, onAction, ...props }: AlertDialogActionProps,
  context: LifecycleScope,
) {
  const scope = useAlert();
  let alive = true;
  context.onCleanup(() => {
    alive = false;
  });
  return (
    <Button
      {...props}
      ref={[composePartRef(scope.parts.action), ref]}
      onAction={(details) => {
        const generation = scope.generation;
        const actionValue = unwrap(props.value) ?? "confirm";
        const result = onAction?.(details);
        if (details.canceled) return;
        const close = () =>
          scope.controller.close(actionValue, {
            reason: "close-press",
            event: details.event,
          });
        if (result)
          return result.then(() => {
            if (alive && !details.canceled && scope.open?.value && scope.generation === generation)
              close();
          });
        close();
      }}
      render={render}
    >
      {children ?? derived(() => unwrap(scope.labels)?.confirm ?? "Confirm")}
    </Button>
  );
}
