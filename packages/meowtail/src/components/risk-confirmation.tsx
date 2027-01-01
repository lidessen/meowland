import { composePartRef, createContext, h, useContext, type Context } from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";
import {
  AlertDialog,
  AlertDialogAction,
  createAlertDialogController,
  type AlertDialogController,
  type AlertDialogProps,
  type AlertDialogActionProps,
} from "./alert-dialog";
import { attachPartAttributes } from "../internal/part-attributes";

export type RiskConfirmationController = AlertDialogController;
export function createRiskConfirmationController(): RiskConfirmationController {
  return createAlertDialogController();
}

export interface RiskConfirmationProps extends AlertDialogProps {
  title?: never;
  description?: never;
  acknowledgeLabel?: never;
  cancelLabel?: never;
  confirmLabel?: never;
  onAcknowledgedChange?: never;
  onCancel?: never;
  onConfirm?: never;
  /** Host-owned acknowledgement, shared with the checkbox rendered in the dialog. */
  acknowledged: MaybeSignal<boolean>;
  disabled?: MaybeSignal<boolean>;
}
interface RiskScope {
  blocked: ReturnType<typeof derived<boolean>>;
  parts: Context<typeof RiskConfirmation>["parts"];
}
const riskContext = createContext<RiskScope | undefined>(undefined);

/**
 * An alert dialog whose confirm action waits for the host's acknowledgement.
 * @keyboardFrom AlertDialog
 */
export function RiskConfirmation(
  { acknowledged, disabled = false, children, render, ref, ...props }: RiskConfirmationProps,
  context: Context<typeof RiskConfirmation>,
) {
  const scope: RiskScope = {
    blocked: derived(() => unwrap(disabled) || !unwrap(acknowledged)),
    parts: context.parts,
  };
  return (
    <AlertDialog
      {...props}
      render={(bindings, state) => {
        const root = { ...bindings, ref: [bindings.ref, composePartRef(context.parts.root), ref] };
        attachPartAttributes(root);
        return render ? render(root, state) : <div {...root} />;
      }}
    >
      <riskContext.Provider value={scope}>{children}</riskContext.Provider>
    </AlertDialog>
  );
}
RiskConfirmation.meta = { name: "risk-confirmation", parts: ["root", "action"] } as const;

export function RiskConfirmationAction({
  render,
  children,
  ref,
  ...props
}: AlertDialogActionProps) {
  const scope = useContext(riskContext);
  if (!scope) throw new Error("RiskConfirmationAction must be rendered inside RiskConfirmation");
  return (
    <AlertDialogAction
      {...props}
      children={children}
      disabled={scope.blocked}
      onClick={(event: MouseEvent) => {
        if (scope.blocked.value) event.preventDefault();
        else if (typeof props.onClick === "function") props.onClick(event);
      }}
      render={(bindings, state) => {
        const action = attachPartAttributes({
          ...bindings,
          disabled: scope.blocked,
          ref: [bindings.ref, composePartRef(scope.parts.action), ref],
        });
        return render ? render(action, state) : <button {...action} />;
      }}
    />
  );
}
