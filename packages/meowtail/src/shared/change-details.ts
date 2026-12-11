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
  | "form-submit"
  | "native-close"
  | "item-press"
  | "imperative";

/** Reasons for selecting one item from a collection. */
export type SelectionChangeReason = "item-press" | "arrow-key" | "imperative";
export type CalendarMonthChangeReason =
  | "previous-press"
  | "next-press"
  | "today-press"
  | "arrow-key"
  | "home-key"
  | "end-key"
  | "page-up-key"
  | "page-down-key"
  | "imperative";
export type TableSelectionChangeReason = "row-press" | "select-all-press" | "imperative";
export type TableSortChangeReason = "sort-press" | "imperative";

/** Reasons for opening one branch or a group of sibling branches. */
export type ExpansionChangeReason = "toggle-press" | "arrow-key" | "asterisk-key" | "imperative";

export type ActionChangeReason = "action-press" | "imperative";
export type InputChangeReason = "input-edit" | "imperative";
export type TokenChangeReason =
  | "enter-key"
  | "separator-key"
  | "draft-paste"
  | "remove-press"
  | "backspace-key"
  | "delete-key"
  | "imperative";
export type ToggleChangeReason = "input-press" | "imperative";
export type NumericChangeReason =
  | "input-edit"
  | "increment-press"
  | "decrement-press"
  | "arrow-key"
  | "imperative";
export type NumericCommitReason =
  | "focus-out"
  | "enter-key"
  | "increment-press"
  | "decrement-press"
  | "control-commit"
  | "imperative";

export interface ChangeDetails<Reason extends string> {
  readonly reason: Reason;
  readonly source: ChangeSource;
  readonly event?: Event;
  cancel(): void;
  readonly canceled: boolean;
}

/** Preserve the keyboard origin of a native activation click. */
export function createActivationOrigin() {
  let key: KeyboardEvent | undefined;
  return {
    remember(event: KeyboardEvent) {
      if (event.key === "Enter" || event.key === " ") key = event;
    },
    take(event: MouseEvent): Event {
      const origin =
        event.detail === 0 && key && event.timeStamp - key.timeStamp < 750 ? key : event;
      key = undefined;
      return origin;
    },
  };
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
  source?: ChangeSource,
): ChangeDetails<Reason> {
  let canceled = false;
  let input = source ?? "programmatic";
  if (source === undefined && event) {
    const pointer = event as Event & { pointerType?: string; detail?: number };
    if (pointer.pointerType === "touch" || pointer.pointerType === "pen")
      input = pointer.pointerType;
    else if (event.type.startsWith("key")) input = "keyboard";
    else if (event.type.startsWith("touch")) input = "touch";
    else if (
      event.type === "input" ||
      event.type === "paste" ||
      event.type === "compositionend" ||
      (event.type === "click" && pointer.detail === 0)
    )
      input = "virtual";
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
