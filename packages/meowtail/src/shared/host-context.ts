import { createContext, h, type Child } from "meowjsx";
import { derived, unwrap, type MaybeSignal, type ReadableSignal } from "meowjsx/signal";

export type HostEdge = "contained" | "shared" | "bleed-inline";

/** The nearest content host's edge contract. Read once in a consumer's setup. */
export const HostContext = createContext<MaybeSignal<HostEdge>>("contained");

/** Embedded Cards force their content slots back to an independent frame. */
export const CardHostBoundary = createContext<MaybeSignal<boolean>>(false);

/** Resets the edge contract across a semantic content barrier. */
export function containedHost(children: Child): Child {
  return h(HostContext.Provider, { value: "contained" }, children);
}

/** Keeps either a plain edge or a host-owned Signal live for descendant consumers. */
export function hostEdgeSignal(edge: MaybeSignal<HostEdge | undefined>): ReadableSignal<HostEdge> {
  return derived(() => unwrap(edge) ?? "contained");
}
