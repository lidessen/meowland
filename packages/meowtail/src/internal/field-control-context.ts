import { createContext, useContext } from "meowjsx";
import type { ReadableSignal } from "meowjsx/signal";

/** The mounted control part may refine the id FieldControl injected into its root. */
export const fieldControlContext = createContext<{
  registerId(id: ReadableSignal<string | undefined>): () => void;
} | null>(null);

export function registerFieldControlId(id: ReadableSignal<string | undefined>) {
  return useContext(fieldControlContext)?.registerId(id) ?? (() => {});
}
