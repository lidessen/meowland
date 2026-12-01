import { createContext, h, useContext, type Context, type Props } from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal } from "meowjsx/signal";
import { ActionRow } from "./action-row";
import { Alert, AlertDescription } from "./alert";
import { Button } from "./button";
import { createPartScope, type PartProps } from "../internal/part-scope";

export interface FormProps extends Props {
  /**
   * Called only after native constraint validation passes, with the form's data including the
   * submitter. The browser's own submission is prevented; the native onSubmit is not forwarded.
   */
  onSubmit: (data: FormData, event: SubmitEvent) => void;
  /** The host is saving: the form reports busy and a submit in the meantime is not reported. */
  busy?: MaybeSignal<boolean>;
  /** A host failure for the whole form, shown above the actions as an alert. */
  error?: MaybeSignal<string | undefined>;
  /** A polite receipt, such as "Saved", shown above the actions. */
  status?: MaybeSignal<string | undefined>;
  submitLabel?: string;
  busyLabel?: string;
  /** Adds a Cancel action; the host decides what cancelling keeps. */
  onCancel?: () => void;
  cancelLabel?: string;
  actions?: never;
  className?: Props["className"];
}

const form = createPartScope<Context<typeof Form>["parts"]>("Form");
/** What `FormActions` shows when it has no children of its own. */
const actionsContext = createContext<{
  busy: MaybeSignal<boolean>;
  submitLabel: string;
  busyLabel: string;
  cancelLabel: string;
  onCancel: (() => void) | undefined;
} | null>(null);

function labelOf(element: Element): string {
  const labels = (element as HTMLInputElement).labels;
  return labels?.[0]?.textContent?.trim() ?? "";
}

/**
 * A native form for a settings or connection task: validation stays native, values stay in the
 * host's controls, and submission, busy state and results belong to the host.
 */
export function Form(
  {
    onSubmit,
    busy = false,
    error,
    status,
    submitLabel = "Save",
    busyLabel = "Saving…",
    onCancel,
    cancelLabel = "Cancel",
    className,
    children,
    ref,
    ...props
  }: FormProps,
  context: Context<typeof Form>,
) {
  // The first invalid control's native message, shown only when the host gives no error.
  const invalidMessage = signal<string | undefined>(undefined);
  const message = derived(() => unwrap(error) ?? invalidMessage.value);
  const receipt = derived(() => unwrap(status));

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    if (unwrap(busy)) return;
    // checkValidity also fires each control's invalid event, so components show their own state.
    if (!form.checkValidity()) {
      const invalid = [...form.elements].find(
        (element) => !(element as HTMLInputElement).validity?.valid,
      ) as HTMLElement | undefined;
      if (invalid) {
        // A hidden native carrier (such as Select's select) names its visible control.
        const visible =
          invalid.getAttribute("aria-hidden") === "true"
            ? form.ownerDocument.getElementById(invalid.getAttribute("aria-labelledby") ?? "")
            : invalid;
        (visible ?? invalid).focus();
        const label = labelOf(visible ?? invalid) || labelOf(invalid);
        const text = (invalid as HTMLInputElement).validationMessage;
        invalidMessage.value = label ? `${label}: ${text}` : text;
      }
      return;
    }
    invalidMessage.value = undefined;
    onSubmit(new FormData(form, event.submitter), event);
  };

  return (
    <form
      {...props}
      noValidate
      className={className}
      aria-busy={derived(() => (unwrap(busy) ? "true" : undefined))}
      onSubmit={submit}
      onInput={() => {
        invalidMessage.value = undefined;
      }}
      ref={[context.parts.root, ref]}
    >
      <form.Provider value={context.parts}>
        <actionsContext.Provider value={{ busy, submitLabel, busyLabel, cancelLabel, onCancel }}>
          <div ref={context.parts.body}>{children}</div>
        </actionsContext.Provider>
      </form.Provider>
      <div hidden={derived(() => !message.value)} ref={context.parts.error}>
        <Alert tone="danger" priority="assertive">
          <AlertDescription>{derived(() => message.value ?? "")}</AlertDescription>
        </Alert>
      </div>
      <p role="status" hidden={derived(() => !receipt.value)} ref={context.parts.status}>
        {derived(() => receipt.value ?? "")}
      </p>
    </form>
  );
}
Form.meta = {
  name: "form",
  parts: ["root", "body", "error", "status", "actions"],
} as const;

/**
 * The form's actions, placed last in the form's column wherever it appears in the children. With
 * no children it shows Cancel (when `onCancel` is set) and the submit button; children replace
 * both, in the order Cancel, then the primary.
 */
export function FormActions({ children, ...props }: PartProps) {
  const defaults = useContext(actionsContext);
  if (!defaults) throw new Error("Form parts require Form");
  const { busy, submitLabel, busyLabel, cancelLabel, onCancel } = defaults;
  return form.part("actions", "div", {
    ...props,
    children: (
      <ActionRow>
        {children ?? [
          onCancel ? (
            <Button type="button" variant="outline" onClick={() => onCancel()}>
              {cancelLabel}
            </Button>
          ) : null,
          <Button type="submit" aria-disabled={derived(() => (unwrap(busy) ? "true" : undefined))}>
            {derived(() => (unwrap(busy) ? busyLabel : submitLabel))}
          </Button>,
        ]}
      </ActionRow>
    ),
  });
}
