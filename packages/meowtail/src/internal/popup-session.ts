import { isSignal, unwrap, type MaybeSignal } from "meowjsx/signal";
import type { ChangeDetails } from "../shared/change-details";

type Origin<Reason extends string> = Pick<ChangeDetails<Reason>, "reason" | "source">;

/** Whether a dismissal proposal is allowed and notifies the host attempt first. */
export function canDismissPopup<Reason extends string>(
  next: boolean,
  reason: Reason,
  event: Event | undefined,
  dismissible: MaybeSignal<boolean>,
  onDismissAttempt?: (attempt: { reason: Reason; event: Event }) => void,
): boolean {
  if (!next && (reason === "escape-key" || reason === "outside-press" || reason === "focus-out")) {
    if (event) onDismissAttempt?.({ reason, event });
    if (!unwrap(dismissible)) return false;
  }
  return true;
}
type SessionReason<Reason extends string> = Reason | "imperative" | "abort" | "unmount";

interface Session<Result, Reason extends string, Data> {
  resolve(result: Result): void;
  cleanup(): void;
  proposing: number;
  close?: { origin: Origin<Reason>; data: Data | undefined };
}

interface OpenOptions {
  prepare?: () => (() => void) | void;
  show(): boolean;
  hide(): boolean;
  focus?(): void;
}

/** Settle a controller session with the owner's open state, independent of surface presence. */
export function createPopupSession<Reason extends string, Result, Data = undefined>(
  requested: MaybeSignal<boolean>,
  result: (origin: Origin<SessionReason<Reason>>, data?: Data) => Result,
) {
  let pending: Session<Result, Reason, Data> | undefined;
  const programmatic = <Kind extends "imperative" | "abort" | "unmount">(reason: Kind) =>
    ({ reason, source: "programmatic" }) as const;
  const release = (session: Session<Result, Reason, Data>) => {
    if (pending !== session) return false;
    pending = undefined;
    session.cleanup();
    return true;
  };
  const finish = (
    session: Session<Result, Reason, Data>,
    origin: Origin<SessionReason<Reason>>,
    data?: Data,
  ) => {
    if (release(session)) session.resolve(result(origin, data));
  };
  const finishClose = (session: Session<Result, Reason, Data>, close = session.close) =>
    finish(session, close?.origin ?? programmatic("imperative"), close?.data);

  return {
    open(
      signal: AbortSignal | undefined,
      { prepare, show, hide, focus }: OpenOptions,
    ): Promise<Result> {
      if (signal?.aborted) return Promise.resolve(result(programmatic("abort")));
      if (pending) finish(pending, programmatic("abort"));
      return new Promise((resolve, reject) => {
        const session: Session<Result, Reason, Data> = { resolve, cleanup: () => {}, proposing: 0 };
        pending = session;
        const unsubscribe = isSignal(requested)
          ? requested.subscribe((next) => {
              if (!next && session.proposing === 0) finishClose(session);
            })
          : undefined;
        const abort = () => {
          if (pending !== session) return;
          finish(session, programmatic("abort"));
          hide();
        };
        signal?.addEventListener("abort", abort, { once: true });
        session.cleanup = () => {
          unsubscribe?.();
          signal?.removeEventListener("abort", abort);
        };
        try {
          const rollback = prepare?.();
          if (pending !== session) return;
          if (!unwrap(requested) && !show()) {
            if (pending === session) rollback?.();
            finish(session, programmatic("imperative"));
          } else if (pending === session) focus?.();
        } catch (error) {
          release(session);
          reject(error);
        }
      });
    },
    close(details: Origin<Reason>, change: () => boolean, data?: Data) {
      const session = pending;
      if (!session) return change();
      session.proposing++;
      let accepted = false;
      try {
        accepted = change();
        if (accepted)
          session.close = { origin: { reason: details.reason, source: details.source }, data };
        return accepted;
      } finally {
        session.proposing--;
        if (session.proposing === 0 && !unwrap(requested)) {
          if (accepted) finishClose(session);
          else finish(session, programmatic("imperative"));
        }
      }
    },
    dispose() {
      if (pending) finish(pending, programmatic("unmount"));
    },
  };
}
