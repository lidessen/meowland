import type { Props } from "meowjsx";
import { derived, signal, type ReadableSignal } from "meowjsx/signal";

interface Composition {
  draft: string;
  revision: number;
  end?: { input: HTMLInputElement; event: CompositionEvent; receivedFinalInput: boolean };
}

function isCompositionInput(event: InputEvent) {
  return (
    event.isComposing ||
    event.inputType === "insertCompositionText" ||
    event.inputType === "insertFromComposition"
  );
}

/** Coordinates an editable text draft with native composition and reset events. */
export function createEditableInput({
  value,
  props,
  recordDraft,
  propose,
  onEdit,
  onNavigate,
  onCompositionChange,
}: {
  value: ReadableSignal<string>;
  props: Props;
  recordDraft: () => number;
  propose: (value: string, event: Event) => boolean | void;
  onEdit?: (event: Event) => void;
  onNavigate: (event: KeyboardEvent) => void;
  onCompositionChange?: (draft: string | null) => void;
}) {
  // Keep the reactive binding stable while the browser owns the editable draft.
  const displayedComposition = signal<string | null>(null);
  const resets = new Set<{ revision: number }>();
  let composition: Composition | undefined;
  let finished: string | undefined;
  let discarded: { finalValue?: string } | undefined;
  let selection:
    | Pick<HTMLInputElement, "selectionStart" | "selectionEnd" | "selectionDirection">
    | undefined;
  let keyboard: KeyboardEvent | undefined;

  const restore = (input: HTMLInputElement, next: string) => {
    if (input.value !== next) input.value = next;
  };
  const apply = (input: HTMLInputElement, event: Event, next: string) => {
    const accepted = !event.defaultPrevented
      ? propose(next, keyboard && event.timeStamp - keyboard.timeStamp < 750 ? keyboard : event)
      : false;
    keyboard = undefined;
    if (input.value !== value.value || next !== value.value) {
      restore(input, value.value);
      if (selection && selection.selectionStart !== null && selection.selectionEnd !== null)
        input.setSelectionRange(
          selection.selectionStart,
          selection.selectionEnd,
          selection.selectionDirection ?? undefined,
        );
    }
    selection = undefined;
    if (accepted !== false) onEdit?.(event);
  };
  const resetComposition = () => {
    const wasComposing = composition !== undefined;
    composition = undefined;
    displayedComposition.value = null;
    if (wasComposing) onCompositionChange?.(null);
  };
  const begin = (input: HTMLInputElement) => {
    discarded = undefined;
    finished = undefined;
    composition = { draft: input.value, revision: recordDraft() };
    displayedComposition.value = input.value;
    return composition;
  };
  const finish = (current: Composition) => {
    // A reset still in flight can discard this composition or be canceled by a form listener.
    if (!current.end || [...resets].some((reset) => reset.revision >= current.revision)) return;
    const { input, event, receivedFinalInput } = current.end;
    apply(input, event, current.draft);
    if (composition !== current) return;
    finished = receivedFinalInput ? undefined : current.draft;
    resetComposition();
  };

  const bindings = {
    onBeforeInput(event: InputEvent) {
      if (typeof props.onBeforeInput === "function") props.onBeforeInput(event);
      const input = event.currentTarget as HTMLInputElement;
      if (!composition || !selection)
        selection = {
          selectionStart: input.selectionStart,
          selectionEnd: input.selectionEnd,
          selectionDirection: input.selectionDirection,
        };
    },
    onInput(event: Event) {
      if (typeof props.onInput === "function") props.onInput(event);
      const input = event.currentTarget as HTMLInputElement;
      const next = input.value;
      const nativeEvent = event as InputEvent;
      const compositionInput = isCompositionInput(nativeEvent);
      if (discarded) {
        const stale = compositionInput || (!nativeEvent.inputType && next === discarded.finalValue);
        if (discarded.finalValue !== undefined) discarded = undefined;
        if (stale) {
          restore(input, value.value);
          return;
        }
      }
      if (composition?.end) {
        if (compositionInput || (!nativeEvent.inputType && next === composition.draft)) {
          composition.draft = next;
          composition.end.receivedFinalInput = true;
          return;
        }
        resetComposition();
      }
      if (composition || nativeEvent.isComposing) {
        const current = composition ?? begin(input);
        if (next !== current.draft) {
          current.draft = next;
          current.revision = recordDraft();
        }
        onCompositionChange?.(next);
        return;
      }
      const duplicate =
        finished !== undefined && (next === value.value || (compositionInput && next === finished));
      finished = undefined;
      if (duplicate) restore(input, value.value);
      else apply(input, event, next);
    },
    onCompositionStart(event: CompositionEvent) {
      begin(event.currentTarget as HTMLInputElement);
      if (typeof props.onCompositionStart === "function") props.onCompositionStart(event);
    },
    onCompositionEnd(event: CompositionEvent) {
      if (typeof props.onCompositionEnd === "function") props.onCompositionEnd(event);
      const input = event.currentTarget as HTMLInputElement;
      if (discarded) {
        discarded.finalValue = input.value;
        restore(input, value.value);
        return;
      }
      const current = composition;
      if (!current) {
        apply(input, event, input.value);
        return;
      }
      current.draft = input.value;
      current.end = { input, event, receivedFinalInput: false };
      finish(current);
    },
    onKeyDown(event: KeyboardEvent) {
      if (typeof props.onKeyDown === "function") props.onKeyDown(event);
      keyboard = event.defaultPrevented ? undefined : event;
      if (
        !event.defaultPrevented &&
        !event.isComposing &&
        event.keyCode !== 229 &&
        (!composition || composition.end)
      )
        onNavigate(event);
    },
  };
  return {
    bindings,
    displayedValue: derived(() => displayedComposition.value ?? value.value),
    get composing() {
      return composition !== undefined;
    },
    clearComposition() {
      if (!composition && displayedComposition.value === null) return;
      if (composition) discarded = { finalValue: composition.draft };
      resetComposition();
      finished = undefined;
      selection = undefined;
      keyboard = undefined;
    },
    trackReset(revision: number) {
      const reset = { revision };
      resets.add(reset);
      return () => {
        resets.delete(reset);
        if (composition) finish(composition);
      };
    },
    reset(input: HTMLInputElement, revision: number) {
      if (composition && composition.revision > revision) {
        onCompositionChange?.(composition.draft);
        restore(input, composition.draft);
        return;
      }
      if (composition && !composition.end) discarded = {};
      if (composition?.end && !composition.end.receivedFinalInput)
        discarded = { finalValue: composition.draft };
      if (!composition && finished !== undefined) discarded = { finalValue: finished };
      resetComposition();
      finished = undefined;
      selection = undefined;
      keyboard = undefined;
      restore(input, value.value);
    },
    dispose() {
      composition = undefined;
      resets.clear();
    },
  };
}

export type EditableInput = ReturnType<typeof createEditableInput>;
