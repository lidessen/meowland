/** The input responsible for a component state change. */
export type ChangeSource =
  | "mouse"
  | "touch"
  | "pen"
  | "keyboard"
  | "virtual"
  | "programmatic"
  | "agent";

/** Reasons shared by the popup family. */
export type PopupChangeReason =
  | "trigger-press"
  | "close-press"
  | "escape-key"
  | "outside-press"
  | "focus-out"
  | "imperative";

/** Reasons for selecting one item from a collection. */
export type SelectionChangeReason = "item-press" | "arrow-key" | "imperative";

export type ActionChangeReason = "action-press" | "imperative";

export interface ChangeDetails<Reason extends string> {
  readonly reason: Reason;
  readonly source: ChangeSource;
  readonly event?: Event;
  cancel(): void;
  readonly canceled: boolean;
}

/** Whether a reason represents an attempt to dismiss an open layer. */
export function isDismissal(reason: string): boolean {
  return (
    reason === "close-press" ||
    reason === "escape-key" ||
    reason === "outside-press" ||
    reason === "focus-out"
  );
}

/** Build details without relying on constructors from the current window. */
export function createChangeDetails<Reason extends string>(
  reason: Reason,
  event?: Event,
  source?: "agent",
): ChangeDetails<Reason> {
  let canceled = false;
  let input: ChangeSource = "programmatic";
  if (source === "agent") input = "agent";
  else if (event) {
    const pointer = event as Event & { pointerType?: string; detail?: number };
    if (pointer.pointerType === "touch" || pointer.pointerType === "pen")
      input = pointer.pointerType;
    else if (event.type.startsWith("key")) input = "keyboard";
    else if (event.type.startsWith("touch")) input = "touch";
    else if (event.type === "click" && pointer.detail === 0) input = "virtual";
    else input = "mouse";
  }
  return {
    reason,
    source: input,
    ...(event ? { event } : {}),
    cancel() {
      canceled = true;
    },
    get canceled() {
      return canceled;
    },
  };
}
