import { claimRealmModule } from "./realm";

claimRealmModule("signal", {});

export { batch, derived, isSignal, mapSignal, signal, unwrap } from "./reactive";
export type { MaybeSignal, ReadableSignal, Signal, WritableSignal } from "./types";
