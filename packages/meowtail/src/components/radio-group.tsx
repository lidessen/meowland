import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Context,
  type Props,
  type PartDescriptor,
} from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal, type ReadableSignal } from "meowjsx/signal";
import { deferStaticAttribute } from "meowjsx/web";
import { createRovingFocus } from "../behaviors/roving-focus";
import { bindAgentActions } from "../internal/agent-actions";
import { fieldInvalidAttributes } from "../internal/field-control-context";
import { bindFormReset } from "../internal/native-form";
import {
  createChangeDetails,
  type ChangeDetails,
  type SelectionChangeReason,
} from "../shared/change-details";
import { elementId } from "../shared/element-id";

export type RadioGroupValueChangeReason = SelectionChangeReason;
export interface RadioGroupState {
  readonly value: ReadableSignal<string | null>;
  readonly disabled: ReadableSignal<boolean>;
  readonly readOnly: ReadableSignal<boolean>;
}
export interface RadioGroupItemState extends RadioGroupState {
  readonly checked: ReadableSignal<boolean>;
  readonly itemDisabled: ReadableSignal<boolean>;
}
export interface RadioGroupController {
  getValue(): string | null;
  setValue(
    value: string | null,
    options?: { reason?: RadioGroupValueChangeReason; event?: Event },
  ): boolean;
}
interface ControllerBinding {
  getValue(): string | null;
  setValue(
    value: string | null,
    options?: { reason?: RadioGroupValueChangeReason; event?: Event },
  ): boolean;
}
const controllerBindings = new WeakMap<RadioGroupController, ControllerBinding>();
export function createRadioGroupController(): RadioGroupController {
  const controller: RadioGroupController = {
    getValue: () => controllerBindings.get(controller)?.getValue() ?? null,
    setValue: (value, options) =>
      controllerBindings.get(controller)?.setValue(value, options) ?? false,
  };
  return controller;
}

export interface RadioGroupProps extends Props {
  /** A Signal keeps a controlled value live. Null means no selection. */
  value?: MaybeSignal<string | null>;
  defaultValue?: string | null;
  onValueChange?: (
    value: string | null,
    details: ChangeDetails<RadioGroupValueChangeReason>,
  ) => void;
  disabled?: MaybeSignal<boolean>;
  /** Live. Prevents selection edits and suspends required validation while retaining submission. */
  readOnly?: MaybeSignal<boolean>;
  required?: MaybeSignal<boolean>;
  name?: string;
  form?: string;
  controller?: RadioGroupController;
  render?: (props: Props, state: RadioGroupState) => Child;
}
export interface RadioGroupItemProps extends Props {
  /** Fixed for this item's mount and unique within the group. */
  value: string;
  disabled?: MaybeSignal<boolean>;
  render?: (props: Props, state: RadioGroupItemState) => Child;
}
export interface RadioGroupPartProps extends Props {
  render?: (props: Props, state: RadioGroupState) => Child;
}
export interface RadioGroupItemPartProps extends Props {
  render?: (props: Props, state: RadioGroupItemState) => Child;
}
interface RegisteredItem {
  disabled: MaybeSignal<boolean>;
  input?: HTMLInputElement;
}
type RadioGroupParts = {
  [K in keyof Context<typeof RadioGroup>["parts"]]: PartDescriptor<string, K>;
};
interface RadioGroupScope {
  parts: RadioGroupParts;
  state: RadioGroupState;
  required: MaybeSignal<boolean>;
  name: string;
  form?: string;
  addItem(value: string, item: RegisteredItem): () => void;
  attach(value: string, item: RegisteredItem, input: HTMLInputElement): () => void;
  request(
    value: string | null,
    reason: RadioGroupValueChangeReason,
    event?: Event,
    source?: "agent",
  ): boolean;
  keydown(event: KeyboardEvent, input: HTMLInputElement): boolean;
  reconcile(): void;
}
interface RadioItemScope {
  group: RadioGroupScope;
  state: RadioGroupItemState;
  labelIds: ReturnType<typeof signal<readonly string[]>>;
  descriptionIds: ReturnType<typeof signal<readonly string[]>>;
  addLabel(id: string): () => void;
  addDescription(id: string): () => void;
}
// Internal presentation hook: another composition may reuse this native radio owner with its own parts.
export const radioGroupPresentation = createContext<RadioGroupParts | null>(null);
const groupContext = createContext<RadioGroupScope | null>(null);
const itemContext = createContext<RadioItemScope | null>(null);
function useGroup(): RadioGroupScope {
  const scope = useContext(groupContext);
  if (!scope) throw new Error("RadioGroup parts require a RadioGroup");
  return scope;
}
function useItem(): RadioItemScope {
  const scope = useContext(itemContext);
  if (!scope) throw new Error("RadioGroup item parts require a RadioGroupItem");
  return scope;
}

/**
 * A native single-selection group with composable items and form semantics.
 * @keyboard ArrowRight, ArrowLeft, ArrowDown, ArrowUp | In an editable group, move and request selection of an enabled choice. Horizontal movement follows text direction.
 * @keyboard Space | In an editable group, request selection of the focused choice.
 */
export function RadioGroup(
  {
    value,
    defaultValue = null,
    onValueChange,
    disabled = false,
    readOnly = false,
    required = false,
    name,
    form,
    controller,
    render,
    children,
    ref,
    ...props
  }: RadioGroupProps,
  context: Context<typeof RadioGroup>,
) {
  const parts = useContext(radioGroupPresentation) ?? context.parts;
  const local = signal<string | null>(defaultValue);
  const current = value === undefined ? local : value;
  const initial = unwrap(current);
  const state: RadioGroupState = {
    value: derived(() => unwrap(current)),
    disabled: derived(() => !!unwrap(disabled)),
    readOnly: derived(() => !!unwrap(readOnly)),
  };
  const items = new Map<string, RegisteredItem>();
  let revision = 0;
  const roving = createRovingFocus<string>({
    items: () =>
      [...items]
        .flatMap(([key, item]) =>
          item.input ? [{ key, el: item.input, disabled: !!unwrap(item.disabled) }] : [],
        )
        .sort((a, b) => (a.el.compareDocumentPosition(b.el) & 4 ? -1 : 1)),
  });
  const reconcile = () => {
    for (const [key, item] of items) if (item.input) item.input.checked = state.value.value === key;
  };
  context.onCleanup(state.value.subscribe(reconcile));
  const request = (
    next: string | null,
    reason: RadioGroupValueChangeReason,
    event?: Event,
    source?: "agent",
  ) => {
    if (
      state.disabled.value ||
      state.readOnly.value ||
      state.value.value === next ||
      (value !== undefined && !onValueChange)
    )
      return false;
    const item = next === null ? undefined : items.get(next);
    if (next !== null && (!item || unwrap(item.disabled) || item.input?.matches(":disabled")))
      return false;
    const details = createChangeDetails(reason, event, source);
    onValueChange?.(next, details);
    if (details.canceled) return false;
    if (value === undefined) {
      revision++;
      local.value = next;
    }
    return true;
  };
  const scope: RadioGroupScope = {
    parts,
    state,
    required: derived(() => !state.readOnly.value && !!unwrap(required)),
    name: name ?? elementId("radio-group"),
    form,
    request,
    reconcile,
    addItem(key, item) {
      if (items.has(key)) throw new Error(`Duplicate RadioGroup item value: ${key}`);
      items.set(key, item);
      return () => {
        if (items.get(key) === item) items.delete(key);
      };
    },
    attach(key, item, input) {
      item.input = input;
      input.defaultChecked = initial === key;
      input.checked = state.value.value === key;
      return () => {
        if (item.input === input) item.input = undefined;
      };
    },
    keydown(event, input) {
      const arrow = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key);
      if (
        state.readOnly.value &&
        (arrow || event.key === " ") &&
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.isComposing
      ) {
        event.preventDefault();
        return true;
      }
      if (!arrow || !roving.keydown(event)) return false;
      const next = roving.stop.value;
      if (next !== null && !request(next, "arrow-key", event)) input.focus();
      reconcile();
      return true;
    },
  };
  if (controller) {
    if (controllerBindings.has(controller))
      throw new Error("RadioGroup controller is already mounted");
    controllerBindings.set(controller, {
      getValue: () => state.value.value,
      setValue: (next, options) => request(next, options?.reason ?? "imperative", options?.event),
    });
    context.onCleanup(() => controllerBindings.delete(controller));
  }
  context.onCleanup(() => roving.dispose());
  const rootRef = (root: HTMLFieldSetElement) =>
    bindFormReset(
      root,
      () => revision,
      (superseded) => {
        if (value === undefined && !superseded) local.value = defaultValue;
        reconcile();
      },
      {
        defer: "task",
        ownsForm: (target) =>
          root.form === target || [...items.values()].some((item) => item.input?.form === target),
      },
    );
  const invalid = fieldInvalidAttributes(props["aria-invalid"]);
  const bindings: Props = {
    ...props,
    role: "radiogroup",
    form,
    disabled: state.disabled,
    "aria-invalid": invalid.aria,
    "aria-readonly": derived(() => (state.readOnly.value ? "true" : undefined)),
    "data-disabled": derived(() => (state.disabled.value ? "" : undefined)),
    "data-invalid": invalid.data,
    "data-readonly": state.readOnly,
    "data-required": derived(() => !!unwrap(required)),
    ref: [
      composePartRef(parts.root),
      rootRef,
      (root: HTMLElement) =>
        bindAgentActions(root, parts.root, {
          setValue: (next) =>
            (typeof next === "string" || next === null) &&
            request(next, "imperative", undefined, "agent"),
        }),
      ref,
    ],
    children: (
      <radioGroupPresentation.Provider value={null}>
        <groupContext.Provider value={scope}>{children}</groupContext.Provider>
      </radioGroupPresentation.Provider>
    ),
  };
  return render ? render(bindings, state) : <fieldset {...bindings} />;
}
RadioGroup.meta = {
  name: "radio-group",
  parts: ["root", "label", "item", "itemContent", "itemLabel", "itemDescription"],
  agent: ["setValue"],
} as const;

/** The native group name, rendered as the fieldset's legend. */
export function RadioGroupLabel({ render, ref, ...props }: RadioGroupPartProps) {
  const scope = useGroup();
  const bindings: Props = { ...props, ref: [composePartRef(scope.parts.label), ref] };
  return render ? render(bindings, scope.state) : <legend {...bindings} />;
}

/** A label wrapper containing a native radio; custom wrappers must forward their bindings. */
export function RadioGroupItem({
  value,
  disabled = false,
  render,
  children,
  ref,
  ...props
}: RadioGroupItemProps) {
  const group = useGroup();
  const record: RegisteredItem = { disabled };
  const release = group.addItem(value, record);
  const labelIds = signal<readonly string[]>([]);
  const descriptionIds = signal<readonly string[]>([]);
  const labels = new Map<symbol, string>();
  const descriptions = new Map<symbol, string>();
  const addId = (map: Map<symbol, string>, target: typeof labelIds, id: string) => {
    const key = Symbol();
    map.set(key, id);
    target.value = [...map.values()];
    return () => {
      map.delete(key);
      target.value = [...map.values()];
    };
  };
  const state: RadioGroupItemState = {
    ...group.state,
    checked: derived(() => group.state.value.value === value),
    itemDisabled: derived(() => group.state.disabled.value || !!unwrap(disabled)),
  };
  const itemScope: RadioItemScope = {
    group,
    state,
    labelIds,
    descriptionIds,
    addLabel: (id) => addId(labels, labelIds, id),
    addDescription: (id) => addId(descriptions, descriptionIds, id),
  };
  let lastEvent: Event | undefined;
  let keyboardPress: KeyboardEvent | undefined;
  let eventTimer: ReturnType<typeof setTimeout> | undefined;
  let keyTimer: ReturnType<typeof setTimeout> | undefined;
  const remember = (event: Event) => {
    lastEvent = event;
    clearTimeout(eventTimer);
    eventTimer = setTimeout(() => {
      if (lastEvent === event) lastEvent = undefined;
    }, 0);
  };
  const explicitLabel = props["aria-label"];
  const explicitLabelledBy = props["aria-labelledby"];
  const explicitDescription = props["aria-describedby"];
  const input = (
    <input
      type="radio"
      data-agent-hidden=""
      name={group.name}
      form={group.form}
      value={value}
      checked={state.checked.value}
      disabled={state.itemDisabled}
      required={group.required}
      aria-label={explicitLabel}
      aria-labelledby={deferStaticAttribute(
        derived(
          () =>
            unwrap(explicitLabelledBy as MaybeSignal<string | undefined>) ??
            (unwrap(explicitLabel as MaybeSignal<string | undefined>)
              ? undefined
              : labelIds.value.join(" ") || undefined),
        ),
      )}
      aria-describedby={deferStaticAttribute(
        derived(
          () =>
            [
              unwrap(explicitDescription as MaybeSignal<string | undefined>),
              ...descriptionIds.value,
            ]
              .filter(Boolean)
              .join(" ") || undefined,
        ),
      )}
      onKeyDown={(event: KeyboardEvent) => {
        if (group.keydown(event, event.currentTarget as HTMLInputElement)) return;
        if (event.key === " ") keyboardPress = event;
      }}
      onKeyUp={(event: KeyboardEvent) => {
        if (event.key === " ") {
          clearTimeout(keyTimer);
          keyTimer = setTimeout(() => {
            keyboardPress = undefined;
          }, 0);
        }
      }}
      onBlur={() => {
        keyboardPress = undefined;
      }}
      onClick={(event: MouseEvent) => {
        const origin = keyboardPress ?? event;
        keyboardPress = undefined;
        clearTimeout(keyTimer);
        if (state.readOnly.value) {
          // Cancel the native activation so the browser rolls back the checked state.
          event.preventDefault();
          return;
        }
        remember(origin);
      }}
      onChange={(event: Event) => {
        if ((event.currentTarget as HTMLInputElement).checked)
          group.request(value, "item-press", lastEvent ?? event);
        lastEvent = undefined;
        clearTimeout(eventTimer);
        group.reconcile();
      }}
      ref={(element: HTMLInputElement) => group.attach(value, record, element)}
    />
  );
  const {
    "aria-label": _label,
    "aria-labelledby": _labelledBy,
    "aria-describedby": _describedBy,
    ...wrapperProps
  } = props;
  const bindings: Props = {
    ...wrapperProps,
    "data-checked": derived(() => (state.checked.value ? "" : undefined)),
    "data-disabled": derived(() => (state.itemDisabled.value ? "" : undefined)),
    "data-readonly": state.readOnly,
    ref: [
      composePartRef(group.parts.item),
      () => () => {
        clearTimeout(eventTimer);
        clearTimeout(keyTimer);
        release();
      },
      ref,
    ],
    children: (
      <itemContext.Provider value={itemScope}>
        {input}
        <span ref={group.parts.itemContent}>{children}</span>
      </itemContext.Provider>
    ),
  };
  try {
    return render ? render(bindings, state) : <label {...bindings} />;
  } catch (error) {
    release();
    throw error;
  }
}

/** Labels the native input even when the item wrapper is not a label element. */
export function RadioGroupItemLabel({ render, id, ref, ...props }: RadioGroupItemPartProps) {
  const item = useItem();
  const labelId = typeof id === "string" ? id : elementId("radio-group-item-label");
  const release = item.addLabel(labelId);
  const bindings: Props = {
    ...props,
    id: labelId,
    ref: [composePartRef(item.group.parts.itemLabel), () => release, ref],
  };
  try {
    return render ? render(bindings, item.state) : <span {...bindings} />;
  } catch (error) {
    release();
    throw error;
  }
}

/** Adds a description to its native radio input. */
export function RadioGroupItemDescription({ render, id, ref, ...props }: RadioGroupItemPartProps) {
  const item = useItem();
  const descriptionId = typeof id === "string" ? id : elementId("radio-group-item-description");
  const release = item.addDescription(descriptionId);
  const bindings: Props = {
    ...props,
    id: descriptionId,
    ref: [composePartRef(item.group.parts.itemDescription), () => release, ref],
  };
  try {
    return render ? render(bindings, item.state) : <span {...bindings} />;
  } catch (error) {
    release();
    throw error;
  }
}
