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
import { createStatePartScope } from "../internal/part-scope";
import { defineController } from "../internal/controller";
import { bindAgentActions } from "../internal/agent-actions";
import { fieldInvalidAttributes } from "../internal/field-control-context";
import { bindFormReset } from "../internal/native-form";
import {
  createChangeDetails,
  type ChangeDetails,
  type SelectionChangeReason,
} from "../shared/change-details";
import { focusElementIfAvailable } from "../shared/dom-root";
import { elementId } from "../shared/element-id";
import { attachPartAttributes } from "../internal/part-attributes";

const interactiveDescendantSelector =
  'a[href], area[href], button, input, select, textarea, label, summary, audio[controls], video[controls], iframe, [contenteditable]:not([contenteditable="false" i]), [role="button"], [role="link"], [role="checkbox"], [role="radio"], [role="switch"], [role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [role="option"], [role="tab"], [role="slider"], [role="spinbutton"], [role="combobox"], [role="textbox"], [role="searchbox"], [role="treeitem"]';

function asElement(target: EventTarget | null): Element | null {
  if (!target || typeof target !== "object" || !("nodeType" in target)) return null;
  const node = target as Node;
  return node.nodeType === 1 ? (node as Element) : node.parentElement;
}

function hasSelectionInElement(element: Element): boolean {
  const selection = element.ownerDocument.defaultView?.getSelection?.();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return false;
  const range = selection.getRangeAt(0);
  if (typeof range.intersectsNode === "function") return range.intersectsNode(element);
  return element.contains(range.startContainer) || element.contains(range.endContainer);
}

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
const radioGroupController = defineController<RadioGroupController>("RadioGroup", {
  getValue: null,
  setValue: false,
});
export function createRadioGroupController(): RadioGroupController {
  return radioGroupController.create();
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
  isArrowActivation(input: HTMLInputElement): boolean;
  consumeArrowActivation(input: HTMLInputElement): boolean;
  reconcile(): void;
}
interface RadioItemScope {
  group: RadioGroupScope;
  parts: RadioGroupParts;
  state: RadioGroupItemState;
  labelIds: ReturnType<typeof signal<readonly string[]>>;
  descriptionIds: ReturnType<typeof signal<readonly string[]>>;
  addLabel(id: string): () => void;
  addDescription(id: string): () => void;
}
// Internal presentation hook: another composition may reuse this native radio owner with its own parts.
export const radioGroupPresentation = createContext<RadioGroupParts | null>(null);
const groupContext = createStatePartScope<RadioGroupScope>("RadioGroup");
const itemContext = createStatePartScope<RadioItemScope>("RadioGroupItem");
function useGroup(): RadioGroupScope {
  return groupContext.use();
}
function useItem(): RadioItemScope {
  return itemContext.use();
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
  let arrowActivation: { input: HTMLInputElement; handled: boolean } | undefined;
  const roving = createRovingFocus<string>({
    items: () =>
      [...items]
        .flatMap(([key, item]) =>
          item.input ? [{ key, el: item.input, disabled: !!unwrap(item.disabled) }] : [],
        )
        .sort((a, b) => {
          const position = a.el.compareDocumentPosition(b.el);
          if (position & a.el.DOCUMENT_POSITION_FOLLOWING) return -1;
          if (position & a.el.DOCUMENT_POSITION_PRECEDING) return 1;
          return 0;
        }),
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
      if (!arrow || state.disabled.value || input.matches(":disabled")) return false;
      const target = roving.resolve(event);
      if (!target) return false;
      event.preventDefault();
      const targetInput = target.el as HTMLInputElement;
      if (state.value.value === target.key && targetInput.checked) return true;
      const accepted = request(target.key, "arrow-key", event);
      if (
        !accepted ||
        state.value.value !== target.key ||
        !targetInput.isConnected ||
        state.disabled.value ||
        state.readOnly.value ||
        targetInput.matches(":disabled")
      ) {
        reconcile();
        return true;
      }
      roving.focus(target.key);
      // Drive the native radio activation path so form listeners receive input/change once.
      if (!targetInput.checked) {
        const activation = { input: targetInput, handled: false };
        arrowActivation = activation;
        try {
          targetInput.click();
        } finally {
          if (arrowActivation === activation) arrowActivation = undefined;
        }
      }
      reconcile();
      return true;
    },
    isArrowActivation(input) {
      return arrowActivation?.input === input && !arrowActivation.handled;
    },
    consumeArrowActivation(input) {
      if (arrowActivation?.input !== input || arrowActivation.handled) return false;
      arrowActivation.handled = true;
      arrowActivation = undefined;
      return true;
    },
  };
  context.onCleanup(
    radioGroupController.bind(controller, {
      getValue: () => state.value.value,
      setValue: (next, options) => request(next, options?.reason ?? "imperative", options?.event),
    }),
  );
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
  attachPartAttributes(bindings);
  return render ? render(bindings, state) : <fieldset {...bindings} />;
}
RadioGroup.meta = {
  name: "radio-group",
  parts: ["root", "label", "item", "itemContent", "itemLabel", "itemDescription"],
  agent: ["setValue"],
} as const;

/** The native group name, rendered as the fieldset's legend. */
export function RadioGroupLabel(props: RadioGroupPartProps) {
  return groupContext.part("label", "legend", props);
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
    parts: group.parts,
    state,
    labelIds,
    descriptionIds,
    addLabel: (id) => addId(labels, labelIds, id),
    addDescription: (id) => addId(descriptions, descriptionIds, id),
  };
  let lastEvent: Event | undefined;
  let keyboardPress: KeyboardEvent | undefined;
  let wrapperActivation: { event: MouseEvent; handled: boolean } | undefined;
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
        if (group.isArrowActivation(event.currentTarget as HTMLInputElement)) {
          keyboardPress = undefined;
          clearTimeout(keyTimer);
          if (state.readOnly.value) event.preventDefault();
          return;
        }
        const activation = wrapperActivation;
        const origin =
          keyboardPress ?? (activation && !activation.handled ? activation.event : event);
        if (activation) activation.handled = true;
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
        if (group.consumeArrowActivation(event.currentTarget as HTMLInputElement)) {
          lastEvent = undefined;
          clearTimeout(eventTimer);
          group.reconcile();
          return;
        }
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
    onClick: consumerOnClick,
    ...wrapperProps
  } = props;
  const bindings: Props = {
    ...wrapperProps,
    "data-checked": derived(() => (state.checked.value ? "" : undefined)),
    "data-disabled": derived(() => (state.itemDisabled.value ? "" : undefined)),
    "data-readonly": state.readOnly,
    onClick(event: MouseEvent) {
      // Ignore the bubbled click from our own forwarded input.click() call.
      if (wrapperActivation) return;
      if (typeof consumerOnClick === "function") consumerOnClick(event);
      if (event.defaultPrevented || event.button !== 0) return;
      const input = record.input;
      const currentTarget = asElement(event.currentTarget);
      if (!input || !currentTarget || currentTarget.closest("label")) return;
      const target = asElement(event.target);
      if (!target || target === input || !currentTarget.contains(target)) return;
      const interactive = target.closest(interactiveDescendantSelector);
      if (interactive && interactive !== currentTarget && currentTarget.contains(interactive)) {
        return;
      }
      if (hasSelectionInElement(currentTarget)) return;
      if (state.itemDisabled.value || input.matches(":disabled")) return;
      focusElementIfAvailable(input, state.itemDisabled.value);
      if (
        !input.isConnected ||
        state.itemDisabled.value ||
        state.readOnly.value ||
        input.matches(":disabled")
      ) {
        return;
      }
      const activation = { event, handled: false };
      wrapperActivation = activation;
      try {
        input.click();
      } finally {
        if (wrapperActivation === activation) wrapperActivation = undefined;
      }
    },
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
  attachPartAttributes(bindings);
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
  try {
    return itemContext.part("itemLabel", "span", {
      ...props,
      id: labelId,
      render,
      ref: [() => release, ref],
    });
  } catch (error) {
    release();
    throw error;
  }
}
export function RadioGroupItemDescription({ render, id, ref, ...props }: RadioGroupItemPartProps) {
  const item = useItem();
  const descriptionId = typeof id === "string" ? id : elementId("radio-group-item-description");
  const release = item.addDescription(descriptionId);
  try {
    return itemContext.part("itemDescription", "span", {
      ...props,
      id: descriptionId,
      render,
      ref: [() => release, ref],
    });
  } catch (error) {
    release();
    throw error;
  }
}
