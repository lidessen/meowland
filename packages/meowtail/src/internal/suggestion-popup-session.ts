import { isSignal, unwrap, type MaybeSignal } from "meowjsx/signal";
import type { ChangeDetails } from "../shared/change-details";

type Origin<Reason extends string> = Pick<ChangeDetails<Reason>, "reason" | "source">;
type Result<Value, Reason extends string> = Origin<Reason | "imperative" | "abort" | "unmount"> & {
  value: Value;
};

interface Session<Value, Reason extends string> {
  resolve(result: Result<Value, Reason>): void;
  cleanup(): void;
  proposing: number;
  close?: Origin<Reason>;
}

/** Settle with the owner's open state. Empty results can temporarily hide the surface. */
export function createSuggestionPopupSession<Value, Reason extends string>(
  requested: MaybeSignal<boolean>,
  getValue: () => Value,
) {
  let pending: Session<Value, Reason> | undefined;
  const result = (origin: Origin<Reason | "imperative" | "abort" | "unmount">) => ({
    ...origin,
    value: getValue(),
  });
  const programmatic = <Kind extends "imperative" | "abort" | "unmount">(reason: Kind) =>
    ({ reason, source: "programmatic" }) as const;
  const release = (session: Session<Value, Reason>) => {
    if (pending !== session) return false;
    pending = undefined;
    session.cleanup();
    return true;
  };
  const finish = (
    session: Session<Value, Reason>,
    origin: Origin<Reason | "imperative" | "abort" | "unmount">,
  ) => {
    if (release(session)) session.resolve(result(origin));
  };

  return {
    open(
      signal: AbortSignal | undefined,
      show: () => boolean,
      hide: () => boolean,
      focus: () => boolean,
    ): Promise<Result<Value, Reason>> {
      if (signal?.aborted) return Promise.resolve(result(programmatic("abort")));
      if (pending) finish(pending, programmatic("abort"));
      return new Promise((resolve, reject) => {
        const session: Session<Value, Reason> = { resolve, cleanup: () => {}, proposing: 0 };
        pending = session;
        const unsubscribe = isSignal(requested)
          ? requested.subscribe((next) => {
              if (!next && session.proposing === 0)
                finish(session, session.close ?? programmatic("imperative"));
            })
          : undefined;
        const abort = () => {
          finish(session, programmatic("abort"));
          hide();
        };
        signal?.addEventListener("abort", abort, { once: true });
        session.cleanup = () => {
          unsubscribe?.();
          signal?.removeEventListener("abort", abort);
        };
        try {
          if (!unwrap(requested) && !show()) finish(session, programmatic("imperative"));
          else if (pending === session) focus();
        } catch (error) {
          release(session);
          reject(error);
        }
      });
    },
    close(details: Origin<Reason>, change: () => boolean) {
      const session = pending;
      if (!session) return change();
      session.proposing++;
      let accepted = false;
      try {
        accepted = change();
        if (accepted) session.close = { reason: details.reason, source: details.source };
        return accepted;
      } finally {
        session.proposing--;
        if (session.proposing === 0 && !unwrap(requested))
          finish(session, (accepted && session.close) || programmatic("imperative"));
      }
    },
    dispose() {
      if (pending) finish(pending, programmatic("unmount"));
    },
  };
}
