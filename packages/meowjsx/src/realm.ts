const realmKey = Symbol.for("meowjsx.realm");

const DUAL_COPY_MESSAGE =
  "meowjsx was evaluated twice in the same JS realm. Two copies split Signal, Context and runtime identity, so every module must share one copy. Map meowjsx and its subpaths to a single URL in the importmap, and mark that shared copy external (for example, append ?external to the import) instead of bundling or importing a second copy.";

interface RealmState {
  readonly token: object;
  readonly modules: Map<string, object>;
}

// A fresh object per evaluated copy of this module distinguishes copies from modules of one copy.
const token: object = Object.freeze({});
const realm = globalThis as unknown as Record<symbol, RealmState | undefined>;

if (realm[realmKey] !== undefined) throw new Error(DUAL_COPY_MESSAGE);
realm[realmKey] = { token, modules: new Map() };

/**
 * Record one module of this copy. Re-evaluating the same module in the same
 * realm creates a new claimant and fails like a second copy. Another copy owns
 * the sentinel only after an explicit test reset, so this copy stays usable.
 */
export function claimRealmModule(name: string, claimant: object): void {
  const state = realm[realmKey];
  if (state?.token !== token) return;
  const previous = state.modules.get(name);
  if (previous === undefined) state.modules.set(name, claimant);
  else if (previous !== claimant) throw new Error(DUAL_COPY_MESSAGE);
}
