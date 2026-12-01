import { h, type Props, type Context } from "meowjsx";
import { batch, derived, signal, unwrap, type MaybeSignal } from "meowjsx/signal";
import { deferStaticAttribute } from "meowjsx/web";
import { createChangeDetails, type ChangeDetails } from "../shared/change-details";
import { Button } from "./button";
import { Input, createInputController, type InputValueChangeReason } from "./input";

const messages = {
  file: "Browse files…",
  directory: "Browse directories…",
  pending: "Choosing…",
  failed: "Could not open the picker; try again or enter a path manually.",
};

/** Typing, a chosen path or a controller write. */
export type PathPickerValueChangeReason = InputValueChangeReason | "action-press";
export interface PathPickerController {
  getValue(): string;
  /** Asks the owner for a new path. It refuses a disabled, read-only or choosing picker. */
  setValue(value: string, options?: { reason?: InputValueChangeReason; event?: Event }): boolean;
  focus(): boolean;
}
const controllerBindings = new WeakMap<PathPickerController, PathPickerController>();
export function createPathPickerController(): PathPickerController {
  const controller: PathPickerController = {
    getValue: () => controllerBindings.get(controller)?.getValue() ?? "",
    setValue: (value, options) =>
      controllerBindings.get(controller)?.setValue(value, options) ?? false,
    focus: () => controllerBindings.get(controller)?.focus() ?? false,
  };
  return controller;
}

export interface PathPickerProps extends Props {
  /** The accessible name of the path field. */
  "aria-label": string;
  label?: never;
  value: MaybeSignal<string>;
  onValueChange: (value: string, details: ChangeDetails<PathPickerValueChangeReason>) => void;
  controller?: PathPickerController;
  /** Selection only supplies a path. Access and persistence belong to the host. */
  onChoose?: () => Promise<string | null>;
  kind?: "file" | "directory";
  disabled?: MaybeSignal<boolean>;
  readOnly?: MaybeSignal<boolean>;
  className?: Props["className"];
}

/**
 * Controlled path editing with an optional host-owned chooser.
 * @keyboardFrom Input
 * @keyboard Enter, Space | Request the host chooser from its focused button when one is available.
 */
export function PathPicker(
  {
    "aria-label": ariaLabel,
    value,
    onValueChange,
    onChoose,
    controller,
    kind = "file",
    disabled = false,
    readOnly = false,
    className,
    children: _children,
    ...props
  }: PathPickerProps,
  context: Context<typeof PathPicker>,
) {
  const pending = signal(false);
  const feedback = signal("");
  const locked = derived(() => unwrap(readOnly) || pending.value);
  const buttonDisabled = derived(() => unwrap(disabled) || unwrap(readOnly) || pending.value);
  const buttonLabel = derived(() => (pending.value ? messages.pending : messages[kind]));
  let disposed = false;
  let button: HTMLButtonElement | undefined;
  context.onCleanup(() => {
    disposed = true;
  });
  const input = createInputController();
  if (controller) {
    if (controllerBindings.has(controller))
      throw new Error("A PathPicker controller can control one mounted PathPicker");
    controllerBindings.set(controller, {
      getValue: () => unwrap(value),
      setValue: (next, options) => input.setValue(next, options),
      focus: () => input.focus(),
    });
    context.onCleanup(() => controllerBindings.delete(controller));
  }
  const choose = async (event: Event) => {
    if (!onChoose || disposed || buttonDisabled.value) return;
    const startingValue = unwrap(value);
    pending.value = true;
    feedback.value = "";
    try {
      const selected = await onChoose();
      if (
        !disposed &&
        !unwrap(disabled) &&
        !unwrap(readOnly) &&
        unwrap(value) === startingValue &&
        selected !== null
      )
        onValueChange(selected, createChangeDetails("action-press", event));
    } catch {
      if (!disposed) feedback.value = messages.failed;
    } finally {
      if (!disposed) {
        // The button's disabled property updates in the signal subscriber, so flush it before focus.
        batch(() => {
          pending.value = false;
        });
        const document = button?.ownerDocument;
        if (
          button?.isConnected &&
          !button.disabled &&
          document &&
          (document.activeElement === document.body || document.activeElement === button)
        )
          button.focus();
      }
    }
  };
  const feedbackId = derived(() => {
    const id = unwrap(props.id);
    return typeof id === "string" ? `${id}-picker-status` : undefined;
  });
  const describedBy = deferStaticAttribute(
    derived(
      () =>
        [unwrap(props["aria-describedby"]), feedbackId.value].filter(Boolean).join(" ") ||
        undefined,
    ),
  );
  return (
    <div className={className} ref={[context.parts.root]}>
      {[
        <div aria-busy={pending} ref={[context.parts.row]}>
          {[
            <div ref={[context.parts.control]}>
              {
                <Input
                  {...props}
                  value={value}
                  controller={input}
                  disabled={disabled}
                  readOnly={locked}
                  aria-label={ariaLabel}
                  aria-describedby={describedBy}
                  onValueChange={(next, details) => {
                    feedback.value = "";
                    onValueChange(next, details);
                  }}
                />
              }
            </div>,
            onChoose ? (
              <span ref={[context.parts.trigger]}>
                {
                  <Button
                    type="button"
                    variant="outline"
                    disabled={buttonDisabled}
                    onClick={choose}
                    ref={(element: HTMLButtonElement) => {
                      button = element;
                    }}
                  >
                    {buttonLabel}
                  </Button>
                }
              </span>
            ) : null,
          ]}
        </div>,
        <span
          id={deferStaticAttribute(feedbackId)}
          role={"status"}
          aria-live={"polite"}
          ref={[context.parts.feedback]}
        >
          {feedback}
        </span>,
      ]}
    </div>
  );
}
PathPicker.meta = {
  name: "path-picker",
  parts: ["root", "row", "control", "trigger", "feedback"],
} as const;
