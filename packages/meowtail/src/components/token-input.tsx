import { h, keyed, type Context, type Props } from "meowjsx";
import { deferStaticAttribute } from "meowjsx/web";
import { derived, signal, unwrap, type MaybeSignal } from "meowjsx/signal";
import { createRovingFocus } from "../behaviors/roving-focus";
import { Icon } from "../icons/icon";
import { defineController } from "../internal/controller";
import { bindAgentActions } from "../internal/agent-actions";
import { createEditableInput } from "../internal/editable-input";
import { bindFormReset } from "../internal/native-form";
import {
  createActivationOrigin,
  createChangeDetails,
  type ChangeDetails,
  type TokenChangeReason,
} from "../shared/change-details";
import { activeElementInRoot } from "../shared/dom-root";
import { elementId } from "../shared/element-id";

export type TokenInputValueChangeReason = TokenChangeReason;

export interface TokenInputItem {
  /** The unique form value this label describes. */
  value: string;
  label: string;
  /** The host could not resolve this entry. */
  invalid?: boolean;
}

export interface TokenInputLabels {
  list: string;
  remove: (label: string) => string;
  invalid: string;
  required: string;
}

interface ChangeOptions {
  reason?: TokenInputValueChangeReason;
  event?: Event;
}

export interface TokenInputController {
  getValue(): readonly string[];
  /** Requests already resolved form values. */
  setValue(value: readonly string[], options?: ChangeOptions): boolean;
  /** Resolves one draft entry and requests that value. */
  add(text: string, options?: ChangeOptions): boolean;
  remove(value: string, options?: ChangeOptions): boolean;
  clear(): boolean;
  focus(): boolean;
}

const tokenInputController = defineController<TokenInputController>("TokenInput", {
  getValue: () => [],
  setValue: false,
  add: false,
  remove: false,
  clear: false,
  focus: false,
});

export function createTokenInputController(): TokenInputController {
  return tokenInputController.create();
}

export interface TokenInputProps extends Props {
  /** Live when passed a Signal. The selected form values, in display order. */
  value?: MaybeSignal<readonly string[]>;
  /** Fixed for the mount. The initial and reset values. */
  defaultValue?: readonly string[];
  /** Fixed for the mount. Receives one cancelable proposal per edit or batch. */
  onValueChange?: (
    value: readonly string[],
    details: ChangeDetails<TokenInputValueChangeReason>,
  ) => void;
  /** Live. Display metadata for known values. An unlisted value displays as written. */
  items?: MaybeSignal<readonly TokenInputItem[]>;
  /** Fixed for the mount. Resolves trimmed draft text against the proposed selection.
   * Return undefined to leave the entry in the draft. The default uses the text itself. */
  resolveValue?: (text: string, selection: readonly string[]) => string | undefined;
  /** Fixed for the mount. Characters that end an entry as they are typed or pasted. */
  separators?: readonly string[];
  /** Live. Overrides the built-in accessible names and validation messages. */
  labels?: MaybeSignal<Partial<TokenInputLabels>>;
  /** Live. Submits one value per selected item under this name. */
  name?: MaybeSignal<string | undefined>;
  /** Fixed for the mount. Associates the field and its values with a form by ID. */
  form?: string;
  /** Live. Requires at least one selected value. */
  required?: MaybeSignal<boolean>;
  /** Live. Overrides the native validity indication. */
  invalid?: MaybeSignal<boolean | undefined>;
  /** Live. Disables edits and excludes the values from submission. */
  disabled?: MaybeSignal<boolean>;
  /** Live. Suppresses edits while keeping the values in submission. */
  readOnly?: MaybeSignal<boolean>;
  /** Live. Hint shown in the empty draft. */
  placeholder?: MaybeSignal<string | undefined>;
  /** Fixed for the mount. Binds imperative edits and focus. */
  controller?: TokenInputController;
  /** The draft pattern is determined by the token selection. */
  pattern?: never;
}

const defaultLabels: TokenInputLabels = {
  list: "Added items",
  remove: (label) => `Remove ${label}`,
  invalid: "Needs attention",
  required: "Add at least one item.",
};

const identity = (text: string) => text;

/**
 * Several values entered as text, with independent labels and native form submission.
 * @keyboard Enter | Submit a nonempty draft. Configured separator keys can also submit it.
 * @keyboard Backspace, ArrowLeft, ArrowRight | From the start of the input, Backspace or the backward arrow focuses the last token. Direction follows text direction.
 * @keyboard Backspace, Delete | Remove the focused token when the field is editable.
 * @keyboard ArrowLeft, ArrowRight | Move between tokens. The forward arrow on the last token returns focus to the input.
 * @keyboard End | Return focus from a token to the input.
 */
export function TokenInput(
  {
    value,
    defaultValue,
    onValueChange,
    items = [],
    resolveValue = identity,
    separators = [","],
    labels,
    name,
    form,
    required = false,
    invalid,
    disabled = false,
    readOnly = false,
    placeholder,
    controller,
    className,
    dir,
    ref,
    onPaste,
    ...props
  }: TokenInputProps,
  context: Context<typeof TokenInput>,
) {
  const controlled = value !== undefined;
  const nodeEnv = (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env
    ?.NODE_ENV;
  if (controlled && defaultValue !== undefined && nodeEnv !== "production")
    console.warn("TokenInput received both value and defaultValue; value owns the state.");

  const initial = [...new Set(defaultValue)];
  const local = signal<readonly string[]>(initial);
  const draft = signal("");
  let revision = 0;
  let selectionRevision = 0;
  let draftRevision = 0;
  const selection = derived(() => (controlled ? [...new Set(unwrap(value))] : local.value));
  const metadata = derived(() => new Map(unwrap(items).map((item) => [item.value, item])));
  const copy = derived(() => ({ ...defaultLabels, ...unwrap(labels) }));
  const locked = derived(() => unwrap(disabled) || unwrap(readOnly));
  const needsValue = derived(() => unwrap(required) && selection.value.length === 0);
  const invalidAttribute = deferStaticAttribute(
    derived(() => {
      const authored = unwrap(invalid) ?? unwrap(props["aria-invalid"]);
      return typeof authored === "boolean" ? String(authored) : authored;
    }),
  );
  const mounted = signal(false);
  // Until mounted, typing into an empty required draft cannot create a submitted token.
  const staticPattern = derived(() => (!mounted.value && needsValue.value ? "(?!)" : undefined));
  const delimiters = separators.filter(Boolean);
  const pattern = delimiters.length ? new RegExp(delimiters.map(escapeSeparator).join("|")) : null;
  let input: HTMLInputElement | undefined;
  let backspaceButton: HTMLButtonElement | undefined;
  const buttons = new Map<string, HTMLButtonElement>();
  const roving = createRovingFocus({
    stop: signal(selection.value.at(-1) ?? null),
    orientation: "horizontal",
    loop: false,
    items: () =>
      selection.value.flatMap((key) => {
        const el = buttons.get(key);
        return el ? [{ key, el }] : [];
      }),
  });
  const tabStop = derived(() => {
    const values = selection.value;
    const stop = roving.stop.value;
    return stop !== null && values.includes(stop) ? stop : values.at(-1);
  });
  const focusDraft = () => {
    if (!input?.isConnected || input.matches(":disabled") || activeElementInRoot(input) === input)
      return false;
    input.focus();
    return activeElementInRoot(input) === input;
  };
  const validate = () => {
    const missing = needsValue.value;
    const message = copy.value.required;
    input?.setCustomValidity(missing ? message : "");
  };
  context.effect(validate);

  const editable = () =>
    Boolean(input?.isConnected && !locked.value && !input.matches(":disabled"));
  const request = (
    values: readonly string[],
    reason: TokenInputValueChangeReason,
    event?: Event,
    source?: "agent",
  ) => {
    if (!editable() || (controlled && !onValueChange)) return false;
    const next = [...new Set(values)];
    const current = selection.value;
    if (next.length === current.length && next.every((item, index) => item === current[index]))
      return false;
    const details = createChangeDetails(reason, event, source);
    onValueChange?.(next, details);
    if (details.canceled) return false;
    if (!controlled) {
      selectionRevision = ++revision;
      local.value = next;
    }
    return true;
  };
  const resolve = (text: string, values: readonly string[]) => {
    const trimmed = text.trim();
    if (!trimmed) return undefined;
    const resolved = resolveValue(trimmed, values);
    return resolved === undefined || values.includes(resolved) ? undefined : resolved;
  };
  const add = (text: string, options?: ChangeOptions, source?: "agent") => {
    if (!editable()) return false;
    const current = selection.value;
    const item = resolve(text, current);
    return (
      item !== undefined &&
      request([...current, item], options?.reason ?? "imperative", options?.event, source)
    );
  };
  const remove = (item: string, options?: ChangeOptions, source?: "agent") =>
    request(
      selection.value.filter((value) => value !== item),
      options?.reason ?? "imperative",
      options?.event,
      source,
    );
  const binding: TokenInputController = {
    getValue: () => selection.value,
    setValue: (values, options) => request(values, options?.reason ?? "imperative", options?.event),
    add,
    remove,
    clear: () => request([], "imperative"),
    focus: focusDraft,
  };
  context.onCleanup(tokenInputController.bind(controller, binding));

  const finishDraft = (
    draft: string,
    reason: TokenInputValueChangeReason,
    event: Event,
    keepTrailing: boolean,
  ) => {
    const entries = pattern ? draft.split(pattern) : [draft];
    const trailing = keepTrailing ? entries.pop() : undefined;
    const next = [...selection.value];
    const rejected: string[] = [];
    for (const entry of entries) {
      if (!entry.trim()) continue;
      const item = resolve(entry, next);
      if (item === undefined) rejected.push(entry);
      else next.push(item);
    }
    if (!request(next, reason, event)) return draft;
    if (trailing) rejected.push(trailing);
    return rejected.join(delimiters[0] ?? "");
  };
  const isModified = (event: KeyboardEvent) =>
    event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
  // Safari can end a composition before the committing keydown, with isComposing false and
  // keyCode 229. Both signals must keep an input method from submitting or deleting a token.
  const isComposing = (event: KeyboardEvent) => event.isComposing || event.keyCode === 229;
  const forwardKey = (element: HTMLElement) =>
    element.ownerDocument.defaultView?.getComputedStyle(element).direction === "rtl"
      ? "ArrowLeft"
      : "ArrowRight";
  const rememberDraft = (next: string) => {
    draftRevision = ++revision;
    draft.value = next;
  };
  const writeDraft = (element: HTMLInputElement, next: string) => {
    if (element.value === next) return;
    rememberDraft(next);
    element.value = next;
  };
  const draftKeydown = (event: KeyboardEvent) => {
    if (isModified(event) || editing.composing || isComposing(event) || !editable()) return;
    const element = event.currentTarget as HTMLInputElement;
    if (event.key === "Enter" || delimiters.includes(event.key)) {
      if (event.key === "Enter" && !element.value.trim()) return;
      event.preventDefault();
      writeDraft(
        element,
        finishDraft(
          element.value,
          event.key === "Enter" ? "enter-key" : "separator-key",
          event,
          false,
        ),
      );
    } else if (
      (event.key === "Backspace" ||
        (event.key !== forwardKey(element) &&
          (event.key === "ArrowLeft" || event.key === "ArrowRight"))) &&
      element.selectionStart === 0 &&
      element.selectionEnd === 0
    ) {
      const last = selection.value.at(-1);
      if (last !== undefined && roving.focus(last)) event.preventDefault();
    }
  };
  const editing = createEditableInput({
    value: draft,
    props,
    recordDraft: () => ++revision,
    propose(next) {
      if (editable()) rememberDraft(next);
    },
    onNavigate: draftKeydown,
  });
  const paste = (event: ClipboardEvent) => {
    if (typeof onPaste === "function") onPaste(event);
    if (event.defaultPrevented || editing.composing || !editable()) return;
    const text = event.clipboardData?.getData("text") ?? "";
    if (!pattern?.test(text)) return;
    event.preventDefault();
    const element = event.currentTarget as HTMLInputElement;
    const start = element.selectionStart ?? element.value.length;
    const end = element.selectionEnd ?? start;
    const combined = element.value.slice(0, start) + text + element.value.slice(end);
    writeDraft(element, finishDraft(combined, "draft-paste", event, true));
  };

  const tokenKeydown = (event: KeyboardEvent, key: string) => {
    if (isModified(event) || isComposing(event) || !editable()) return;
    const element = event.currentTarget as HTMLButtonElement;
    if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      backspaceButton = event.key === "Backspace" ? element : undefined;
      if (
        !remove(key, { reason: event.key === "Backspace" ? "backspace-key" : "delete-key", event })
      )
        backspaceButton = undefined;
    } else if (
      event.key === "End" ||
      (event.key === forwardKey(element) && selection.value.at(-1) === key)
    ) {
      event.preventDefault();
      focusDraft();
    } else {
      roving.keydown(event);
    }
  };
  const releaseButton = (button: HTMLButtonElement, key: string) => {
    if (activeElementInRoot(button) === button) {
      const token = button.parentElement;
      const sibling =
        (backspaceButton === button ? token?.previousElementSibling : undefined) ??
        token?.nextElementSibling;
      const adjacent = sibling?.lastElementChild;
      queueMicrotask(() => {
        if (!input?.isConnected) return;
        const active = activeElementInRoot(input);
        if (active && active !== input.ownerDocument.body) return;
        for (const [key, element] of buttons) {
          if (element === adjacent && roving.focus(key)) return;
        }
        focusDraft();
      });
    }
    if (backspaceButton === button) backspaceButton = undefined;
    if (buttons.get(key) === button) buttons.delete(key);
  };

  return (
    <div className={className} dir={dir} ref={context.parts.root}>
      <div
        ref={context.parts.control}
        onClick={(event: MouseEvent) => {
          if (event.target === event.currentTarget) focusDraft();
        }}
      >
        <ul role="list" aria-label={derived(() => copy.value.list)} ref={context.parts.list}>
          {keyed(
            selection,
            (item) => item,
            (item) => {
              const key = item.value;
              const descriptionId = elementId("token-error");
              const label = derived(() => metadata.value.get(key)?.label ?? key);
              const itemInvalid = derived(() => metadata.value.get(key)?.invalid === true);
              const activation = createActivationOrigin();
              return (
                <li
                  data-invalid={itemInvalid}
                  onClick={(event: MouseEvent) => {
                    // The token's label and padding are part of the field, not a dead click zone.
                    if (!buttons.get(key)?.contains(event.target as Node)) focusDraft();
                  }}
                  ref={context.parts.token}
                >
                  <span ref={context.parts.label}>{label}</span>
                  <span
                    id={descriptionId}
                    hidden={derived(() => !itemInvalid.value)}
                    ref={context.parts.invalid}
                  >
                    {derived(() => copy.value.invalid)}
                  </span>
                  <button
                    type="button"
                    tabIndex={derived(() => (!locked.value && tabStop.value === key ? 0 : -1))}
                    disabled={locked}
                    aria-label={derived(() => copy.value.remove(label.value))}
                    aria-describedby={derived(() =>
                      itemInvalid.value ? descriptionId : undefined,
                    )}
                    onFocus={() => {
                      roving.stop.value = key;
                    }}
                    onBlur={(event: FocusEvent) => {
                      if (backspaceButton === event.currentTarget) backspaceButton = undefined;
                    }}
                    onKeyDown={(event: KeyboardEvent) => {
                      activation.remember(event);
                      tokenKeydown(event, key);
                    }}
                    onClick={(event: MouseEvent) => {
                      const origin = activation.take(event);
                      (event.currentTarget as HTMLButtonElement).focus();
                      remove(key, { reason: "remove-press", event: origin });
                    }}
                    ref={[
                      context.parts.remove,
                      (element: HTMLButtonElement) => {
                        buttons.set(key, element);
                        return () => releaseButton(element, key);
                      },
                    ]}
                  >
                    <Icon name="x" />
                  </button>
                </li>
              );
            },
          )}
        </ul>
        <input
          {...props}
          type="text"
          form={form}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={readOnly}
          required={needsValue}
          pattern={staticPattern}
          aria-required={derived(() => (unwrap(required) ? "true" : undefined))}
          aria-invalid={invalidAttribute}
          data-disabled={disabled}
          data-readonly={readOnly}
          data-required={required}
          data-invalid={deferStaticAttribute(derived(() => invalidAttribute.value === "true"))}
          autoComplete="off"
          {...editing.bindings}
          onBeforeInput={(event: InputEvent) => {
            // Disabled and read-only fields must also refuse edits an input method proposes.
            if (!editable()) event.preventDefault();
            editing.bindings.onBeforeInput(event);
          }}
          onPaste={paste}
          ref={[
            context.parts.input,
            (element: HTMLInputElement) => {
              input = element;
              mounted.value = true;
              validate();
              const unbind = bindAgentActions(element, context.parts.input, {
                add: (text) => typeof text === "string" && add(text, undefined, "agent"),
                remove: (value) => typeof value === "string" && remove(value, undefined, "agent"),
                clear: () => request([], "imperative", undefined, "agent"),
                focus: focusDraft,
              });
              const releaseReset = bindFormReset(
                element,
                () => revision,
                (_, capturedRevision) => {
                  if (input !== element) return;
                  if (!controlled && selectionRevision <= capturedRevision) local.value = initial;
                  if (draftRevision <= capturedRevision) draft.value = "";
                  editing.reset(element, capturedRevision);
                  validate();
                },
                { defer: "task", track: editing.trackReset },
              );
              return () => {
                releaseReset();
                editing.dispose();
                unbind?.();
                input = undefined;
              };
            },
            ref,
          ]}
        />
      </div>
      {name === undefined
        ? null
        : keyed(
            selection,
            (item) => item,
            (item) => (
              <input type="hidden" name={name} value={item.value} form={form} disabled={disabled} />
            ),
          )}
    </div>
  );
}
TokenInput.meta = {
  name: "token-input",
  parts: ["root", "control", "list", "token", "label", "invalid", "remove", "input"],
  agent: ["add", "remove", "clear", "focus"],
} as const;

function escapeSeparator(separator: string) {
  return separator.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
