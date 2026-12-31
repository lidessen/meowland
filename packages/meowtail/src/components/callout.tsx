import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Context,
  type Props,
} from "meowjsx";
import { derived, signal, unwrap, type ReadableSignal } from "meowjsx/signal";
import { deferStaticAttribute } from "meowjsx/web";

import { elementId } from "../shared/element-id";
import { calloutOptions } from "./callout.options";
import { attachPartAttributes } from "../internal/part-attributes";

export { calloutOptions } from "./callout.options";

export interface CalloutPartProps extends Props {
  /** Chooses the part's element once per mount. Forward the supplied bindings. */
  render?: (props: Props) => Child;
}

export interface CalloutProps extends CalloutPartProps, ThemedProps<typeof calloutOptions> {
  role?: never;
  "aria-live"?: never;
  "aria-atomic"?: never;
}

interface CalloutScope {
  parts: Context<typeof Callout>["parts"];
  registerTitle(id: ReadableSignal<string>): () => void;
}

const calloutContext = createContext<CalloutScope | null>(null);

function useCallout() {
  const scope = useContext(calloutContext);
  if (!scope) throw new Error("Callout parts require a Callout");
  return scope;
}

/**
 * A static aside in a reading view. Compose optional CalloutIcon and CalloutTitle
 * before CalloutBody as direct children. The title names the aside when present.
 */
export function Callout(
  { children, tone: _tone, render, ref, ...props }: CalloutProps,
  context: Context<typeof Callout>,
) {
  const title = signal<ReadableSignal<string> | undefined>(undefined);
  const scope: CalloutScope = {
    parts: context.parts,
    registerTitle(id) {
      title.value = id;
      return () => {
        if (title.value === id) title.value = undefined;
      };
    },
  };
  const bindings: Props = {
    ...props,
    "aria-labelledby": deferStaticAttribute(
      derived(() => unwrap(props["aria-labelledby"]) ?? title.value?.value),
    ),
    ref: [composePartRef(context.parts.root), ref],
    children: <calloutContext.Provider value={scope}>{children}</calloutContext.Provider>,
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <aside {...bindings} />;
}

Callout.meta = {
  name: "callout",
  parts: ["root", "title", "icon", "body"],
  style: defineStyleProps(calloutOptions, { defaults: { tone: "note" } }),
} as const;

/** The optional title. Use render to supply a heading at the document's level. */
export function CalloutTitle({ id, render, ref, ...props }: CalloutPartProps) {
  const scope = useCallout();
  let generated: string | undefined;
  const titleId = derived(
    () => (unwrap(id) as string | undefined) ?? (generated ??= elementId("callout-title")),
  );
  const release = scope.registerTitle(titleId);
  const bindings: Props = {
    ...props,
    id: deferStaticAttribute(titleId),
    ref: [composePartRef(scope.parts.title), () => release, ref],
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <strong {...bindings} />;
}

/** Optional decorative content. Supply a glyph without interactive descendants. */
export function CalloutIcon({ render, ref, ...props }: CalloutPartProps) {
  const { parts } = useCallout();
  const bindings: Props = {
    ...props,
    "aria-hidden": "true",
    ref: [composePartRef(parts.icon), ref],
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <span {...bindings} />;
}

/** The annotation's document content. */
export function CalloutBody({ render, ref, ...props }: CalloutPartProps) {
  const { parts } = useCallout();
  const bindings: Props = { ...props, ref: [composePartRef(parts.body), ref] };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <div {...bindings} />;
}
