import { createContext, useContext, type Props } from "meowjsx";
import { derived, unwrap, type ReadableSignal } from "meowjsx/signal";
import { deferStaticAttribute } from "meowjsx/web";

/** The mounted control part may refine the id FieldControl injected into its root. */
export const fieldControlContext = createContext<{
  registerId(id: ReadableSignal<string | undefined>): () => void;
} | null>(null);

export function registerFieldControlId(id: ReadableSignal<string | undefined>) {
  return useContext(fieldControlContext)?.registerId(id) ?? (() => {});
}

/** Match the native control's presence attribute to its final Field validity. */
export function fieldInvalidAttributes(value: Props["aria-invalid"]) {
  const aria = deferStaticAttribute(
    derived(() => {
      const invalid = unwrap(value);
      return typeof invalid === "boolean" ? String(invalid) : invalid;
    }),
  );
  return { aria, data: deferStaticAttribute(derived(() => aria.value === "true")) };
}
