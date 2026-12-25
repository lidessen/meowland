import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Context,
  type Props,
  type VNode,
} from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal, type ReadableSignal } from "meowjsx/signal";
import { deferStaticAttribute } from "meowjsx/web";
import { elementId } from "../shared/element-id";
import { fieldControlContext } from "../internal/field-control-context";

export interface FieldState {
  readonly invalid: ReadableSignal<boolean | undefined>;
}

export interface FieldProps extends Props {
  label?: never;
  description?: never;
  error?: never;
  htmlFor?: never;
  descriptionId?: never;
  errorId?: never;
  /** Overrides the error state. Leave undefined to use the native validity and visible errors. */
  invalid?: MaybeSignal<boolean | undefined>;
  render?: (props: Props, state: FieldState) => Child;
}

export interface FieldPartProps extends Props {
  render?: (props: Props, state: FieldState) => Child;
}

export interface FieldLabelProps extends FieldPartProps {
  htmlFor?: never;
}

interface Message {
  readonly id: ReadableSignal<string>;
  readonly visible: ReadableSignal<boolean>;
  readonly error: boolean;
}

interface FieldScope {
  readonly parts: Context<typeof Field>["parts"];
  readonly state: FieldState;
  readonly labelCount: ReadableSignal<number>;
  readonly controlId: ReadableSignal<string | undefined>;
  readonly messages: ReadableSignal<readonly Message[]>;
  addLabel(): () => void;
  addControl(id: ReadableSignal<string | undefined>): () => void;
  addMessage(message: Message): () => void;
}

const fieldScope = createContext<FieldScope | null>(null);

function useField() {
  const scope = useContext(fieldScope);
  if (!scope) throw new Error("Field parts require a Field");
  return scope;
}

/** Coordinates a label, one control and its messages. */
export function Field(
  { invalid, render, children, ref, ...props }: FieldProps,
  context: Context<typeof Field>,
) {
  const labelCount = signal(0);
  const control = signal<ReadableSignal<string | undefined> | undefined>(undefined);
  const messages = signal<readonly Message[]>([]);
  const state = {
    invalid: derived(() => {
      const explicit = unwrap(invalid);
      if (explicit !== undefined) return explicit;
      const errors = messages.value.filter((entry) => entry.error);
      return errors.length ? errors.some((entry) => entry.visible.value) : undefined;
    }),
  };
  const scope: FieldScope = {
    parts: context.parts,
    state,
    labelCount,
    controlId: derived(() => control.value?.value),
    messages,
    addLabel() {
      labelCount.value++;
      return () => {
        labelCount.value--;
      };
    },
    addControl(id) {
      if (control.value) throw new Error("A Field can associate one control");
      control.value = id;
      return () => {
        if (control.value === id) control.value = undefined;
      };
    },
    addMessage(message) {
      messages.value = [...messages.value, message];
      return () => {
        messages.value = messages.value.filter((entry) => entry !== message);
      };
    },
  };
  const bindings: Props = {
    ...props,
    "data-invalid": deferStaticAttribute(derived(() => state.invalid.value === true)),
    ref: [composePartRef(context.parts.root), ref],
    children: <fieldScope.Provider value={scope}>{children}</fieldScope.Provider>,
  };
  return render ? render(bindings, state) : <div {...bindings} />;
}
Field.meta = {
  name: "field",
  parts: ["root", "label", "description", "error", "control"],
} as const;

/** Labels the native element bound by FieldControl. */
export function FieldLabel({ render, ref, ...props }: FieldLabelProps) {
  const scope = useField();
  const release = scope.addLabel();
  const bindings: Props = {
    ...props,
    htmlFor: deferStaticAttribute(scope.controlId),
    ref: [composePartRef(scope.parts.label), () => release, ref],
  };
  return render ? render(bindings, scope.state) : <label {...bindings} />;
}

function isVNode(value: Child | undefined): value is VNode {
  return typeof value === "object" && value !== null && "type" in value && "props" in value;
}

/** Wraps and wires one native control or a component that forwards native control attributes. */
export function FieldControl({ render, ref, children, ...props }: FieldPartProps) {
  const scope = useField();
  const control = Array.isArray(children) && children.length === 1 ? children[0] : children;
  if (!isVNode(control)) throw new Error("FieldControl requires one control element");
  let generated: string | undefined;
  const authoredId = control.props.id as MaybeSignal<string | undefined>;
  const injectedId = derived(
    () =>
      unwrap(authoredId) ??
      (scope.labelCount.value ? (generated ??= elementId("field")) : undefined),
  );
  const registeredId = signal<ReadableSignal<string | undefined> | undefined>(undefined);
  const id = derived(() => registeredId.value?.value ?? injectedId.value);
  const release = scope.addControl(id);
  const next: Props = {
    ...control.props,
    id: typeof authoredId === "string" ? authoredId : deferStaticAttribute(injectedId),
    "aria-describedby": deferStaticAttribute(
      derived(() => {
        const existing = unwrap(control.props["aria-describedby"]);
        const authored =
          typeof existing === "string" ? existing.trim().split(/\s+/).filter(Boolean) : [];
        const messages = scope.messages.value.filter((message) => message.visible.value);
        const ids = messages
          .sort((left, right) => Number(left.error) - Number(right.error))
          .map((message) => message.id.value);
        return [...new Set([...authored, ...ids])].join(" ") || undefined;
      }),
    ),
    "aria-invalid": deferStaticAttribute(
      derived(() => {
        const invalid = scope.state.invalid.value;
        return invalid === undefined
          ? unwrap(control.props["aria-invalid"])
          : invalid
            ? "true"
            : "false";
      }),
    ),
  };
  const bindings: Props = {
    ...props,
    children: (
      <fieldControlContext.Provider
        value={{
          registerId(actual) {
            if (registeredId.value) throw new Error("A FieldControl can register one control part");
            registeredId.value = actual;
            return () => {
              if (registeredId.value === actual) registeredId.value = undefined;
            };
          },
        }}
      >
        {{ ...control, props: next }}
      </fieldControlContext.Provider>
    ),
    ref: [composePartRef(scope.parts.control), () => release, ref],
  };
  return render ? render(bindings, scope.state) : <div {...bindings} />;
}

function hasMessageContent(message: unknown): boolean {
  if (message === undefined || message === null || message === false || message === "") {
    return false;
  }
  if (typeof message === "string") return message.trim() !== "";
  if (Array.isArray(message)) return message.some((entry) => hasMessageContent(unwrap(entry)));
  return true;
}

function fieldMessage(
  { render, id, hidden, children, ref, ...props }: FieldPartProps,
  error: boolean,
) {
  const scope = useField();
  const kind = error ? "error" : "description";
  let generated: string | undefined;
  const resolvedId = derived(
    () => (unwrap(id) as string | undefined) ?? (generated ??= elementId(`field-${kind}`)),
  );
  const visible = derived(() => !unwrap(hidden) && hasMessageContent(unwrap(children)));
  const release = scope.addMessage({ id: resolvedId, visible, error });
  const bindings: Props = {
    ...props,
    id: deferStaticAttribute(resolvedId),
    children,
    hidden: derived(() => !visible.value),
    ref: [composePartRef(scope.parts[kind]), () => release, ref],
  };
  return render ? render(bindings, scope.state) : <span {...bindings} />;
}

/** Associates visible help text with the control. */
export function FieldDescription(props: FieldPartProps) {
  return fieldMessage(props, false);
}

/** Associates a visible error with the control and provides its default invalid state. */
export function FieldError(props: FieldPartProps) {
  return fieldMessage(props, true);
}
