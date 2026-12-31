import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Context,
  type Props,
} from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal, type ReadableSignal } from "meowjsx/signal";
import { deferStaticAttribute } from "meowjsx/web";
import { elementId } from "../shared/element-id";
import { attachPartAttributes } from "../internal/part-attributes";

export interface FieldsetState {
  readonly disabled: ReadableSignal<boolean>;
}

export interface FieldsetProps extends Props {
  disabled?: MaybeSignal<boolean>;
  render?: (props: Props, state: FieldsetState) => Child;
}

export interface FieldsetPartProps extends Props {
  render?: (props: Props, state: FieldsetState) => Child;
}

export interface FieldsetDescriptionProps extends FieldsetPartProps {
  /** A stable ID for this description, generated when omitted. */
  id?: string;
}

const fieldsetScope = createContext<{
  parts: Context<typeof Fieldset>["parts"];
  state: FieldsetState;
  addDescription(id: string): () => void;
} | null>(null);

function useFieldset() {
  const scope = useContext(fieldsetScope);
  if (!scope) throw new Error("Fieldset parts require a Fieldset");
  return scope;
}

/** Groups related form controls and applies the browser's disabled and validation semantics. */
export function Fieldset(
  { disabled = false, render, ref, children, ...props }: FieldsetProps,
  context: Context<typeof Fieldset>,
) {
  const entries = new Map<symbol, string>();
  const ids = signal<readonly string[]>([]);
  const state = { disabled: derived(() => Boolean(unwrap(disabled))) };
  const scope = {
    parts: context.parts,
    state,
    addDescription(id: string) {
      const token = Symbol();
      entries.set(token, id);
      ids.value = [...entries.values()];
      return () => {
        entries.delete(token);
        ids.value = [...entries.values()];
      };
    },
  };
  const bindings: Props = {
    ...props,
    disabled: state.disabled,
    "aria-describedby": deferStaticAttribute(
      derived(() => {
        const explicit = unwrap(props["aria-describedby"] as MaybeSignal<string | undefined>);
        const words =
          typeof explicit === "string" ? explicit.trim().split(/\s+/).filter(Boolean) : [];
        return [...new Set([...words, ...ids.value])].join(" ") || undefined;
      }),
    ),
    ref: [composePartRef(context.parts.root), ref],
    children: <fieldsetScope.Provider value={scope}>{children}</fieldsetScope.Provider>,
  };
  attachPartAttributes(bindings);
  return render ? render(bindings, state) : <fieldset {...bindings} />;
}

Fieldset.meta = {
  name: "fieldset",
  parts: ["root", "legend", "description", "content"],
} as const;

/** Keep this first in a native Fieldset so the browser uses it as the group name. */
export function FieldsetLegend({ render, ref, ...props }: FieldsetPartProps) {
  const scope = useFieldset();
  const bindings: Props = { ...props, ref: [composePartRef(scope.parts.legend), ref] };
  attachPartAttributes(bindings);
  return render ? render(bindings, scope.state) : <legend {...bindings} />;
}

/** Adds this part's ID to the Fieldset's accessible description. */
export function FieldsetDescription({ render, ref, id, ...props }: FieldsetDescriptionProps) {
  const scope = useFieldset();
  const descriptionId = typeof id === "string" ? id : elementId("fieldset-description");
  const release = scope.addDescription(descriptionId);
  const bindings: Props = {
    ...props,
    id: descriptionId,
    ref: [composePartRef(scope.parts.description), () => release, ref],
  };
  attachPartAttributes(bindings);
  try {
    return render ? render(bindings, scope.state) : <p {...bindings} />;
  } catch (error) {
    release();
    throw error;
  }
}

/** Contains the controls and provides their themed spacing. */
export function FieldsetContent({ render, ref, ...props }: FieldsetPartProps) {
  const scope = useFieldset();
  const bindings: Props = { ...props, ref: [composePartRef(scope.parts.content), ref] };
  attachPartAttributes(bindings);
  return render ? render(bindings, scope.state) : <div {...bindings} />;
}
