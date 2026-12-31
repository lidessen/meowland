import { defineStyleProps } from "meowcss/meowjsx";
import { createContext, Fragment, h, keyed, useContext, type Context, type Props } from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal } from "meowjsx/signal";
import { createListbox } from "../behaviors";
import { defineController } from "../internal/controller";
import { createPopup } from "../internal/popup";
import { bindAgentActions } from "../internal/agent-actions";
import {
  createChangeDetails,
  type ChangeDetails,
  type InputChangeReason,
} from "../shared/change-details";
import { activeElementInRoot, elementByIdInRoot } from "../shared/dom-root";
import { elementId } from "../shared/element-id";
import {
  findComposerTrigger,
  insertComposerSuggestion,
  type ComposerSuggestion,
  type ComposerTrigger,
  type ComposerTriggerMatch,
} from "./composer-triggers";
import { promptInputOptions } from "./prompt-input.options";
import { Icon } from "../icons/icon";
import { createPartScope, takeParts, type PartProps } from "../internal/part-scope";
import { partAttributes } from "../internal/part-attributes";

export type PromptInputSubmit = (event: SubmitEvent) => void;
export type PromptInputInput = (event: Event) => void;
export type PromptInputValueChangeReason = InputChangeReason | "suggestion-accept";
export interface PromptInputController {
  getValue(): string;
  setValue(
    value: string,
    options?: { reason?: PromptInputValueChangeReason; event?: Event },
  ): boolean;
  clear(): boolean;
  focus(): boolean;
}
const promptInputController = defineController<PromptInputController>("PromptInput", {
  getValue: "",
  setValue: false,
  clear: false,
  focus: false,
});

export function createChatComposerController(): PromptInputController {
  return promptInputController.create();
}

export interface PromptInputLabels {
  /** The field's placeholder when `placeholder` is not given. Defaults to "Write a message…". */
  placeholder?: string;
  /** The field's accessible name. Defaults to "Message". */
  input?: string;
  /** The send button's accessible name. Defaults to "Send". */
  submit?: string;
  /** The status shown while a trigger's lookup is pending. Defaults to "Loading suggestions". */
  loading?: string;
  /** The suggestion list's accessible name when its trigger has no label. Defaults to "Suggestions". */
  suggestions?: string;
  /** The live announcement of the open list. Defaults to "Mentions: 3 suggestions". */
  suggestionCount?: (label: string, count: number) => string;
}

export interface PromptInputProps extends Props {
  /** Live built-in copy: the placeholder, accessible names and suggestion status text. */
  labels?: MaybeSignal<PromptInputLabels>;
  /** Controlled text; a Signal stays live. Omit it to keep a local draft that starts at defaultValue. */
  value?: MaybeSignal<string>;
  defaultValue?: string;
  /** Called before an edit, accepted suggestion or controller write; form reset is silent. */
  onValueChange?: (value: string, details: ChangeDetails<PromptInputValueChangeReason>) => void;
  controller?: PromptInputController;
  /** Wins over `labels.placeholder`. */
  placeholder?: MaybeSignal<string>;
  inputLabel?: never;
  attachments?: never;
  trailing?: never;
  hint?: never;
  hintId?: never;
  submitContent?: never;
  submitLabel?: never;
  disabled?: MaybeSignal<boolean>;
  readOnly?: MaybeSignal<boolean>;
  /** Prevent another submission while keeping the draft editable. */
  submitDisabled?: MaybeSignal<boolean>;
  /**
   * Which key submits: "none" (Enter inserts a newline), "enter" (Shift+Enter for a newline) or
   * "mod-enter" (Cmd+Enter or Ctrl+Enter). A blocked composer swallows the key; IME composition never
   * submits. Fixed for the mount.
   */
  submitOn?: "none" | "enter" | "mod-enter";
  /** Characters that open host suggestions while writing. Fixed for the mount; use `disabled` on one. */
  triggers?: readonly ComposerTrigger[];
  /** Where the suggestion list opens relative to the writing surface; it flips when there is no room. */
  suggestionSide?: "top" | "bottom";
  suggestionPlacement?: never;
  loadingMessage?: never;
  onSubmit?: PromptInputSubmit;
  onInput?: PromptInputInput;
}

const composer = createPartScope<Context<typeof PromptInput>["parts"]>("PromptInput");
const composerHint = createContext<string | undefined>(undefined);

interface ActiveTrigger extends ComposerTriggerMatch {
  trigger: ComposerTrigger;
}

const sameMatch = (a: ActiveTrigger | null, b: ActiveTrigger | null) =>
  a === b || (!!a && !!b && a.index === b.index && a.char === b.char && a.query === b.query);

/**
 * The message input of a conversation, with attachments, choices, suggestions and send. Compose
 * its regions as direct children: a `PromptInputAttachments` above the field, a
 * `PromptInputTrailing` with the choices beside send, a `PromptInputHint` below the surface
 * (the textarea is described by it automatically) and a `PromptInputSubmitContent` for the
 * send button's visible content. The composer lifts them out by component identity; every other
 * child is an action in front of them, such as an attach button.
 * @keyboard ArrowDown, ArrowUp | Move the highlighted suggestion while the list is open.
 * @keyboard Enter, Tab | Accept an available suggestion while the list is open.
 * @keyboard Escape | Close the open suggestions.
 * @keyboard Enter | Request submission in `submitOn="enter"` mode when no modifier is pressed and no suggestion is accepted.
 * @keyboard Ctrl+Enter, Meta+Enter | Request submission in `submitOn="mod-enter"` mode when Alt is released and no suggestion is accepted.
 */
export function PromptInput(
  {
    value,
    defaultValue,
    onValueChange,
    controller,
    labels,
    placeholder,
    disabled = false,
    readOnly = false,
    submitDisabled = false,
    submitOn = "none",
    triggers = [],
    suggestionSide = "top",
    onSubmit,
    onInput,
    layout: _layout,
    surface: _surface,
    children,
    className,
    ref,
    ...props
  }: PromptInputProps,
  context: Context<typeof PromptInput>,
) {
  const words = derived(() => unwrap(labels));
  const loadingMessage = derived(() => words.value?.loading ?? "Loading suggestions");
  const controlled = value !== undefined;
  const initial = defaultValue ?? "";
  const nodeEnv = (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env
    ?.NODE_ENV;
  if (controlled && defaultValue !== undefined && nodeEnv !== "production")
    console.warn("PromptInput received both value and defaultValue; value owns the state.");
  const local = signal(initial);
  const current = controlled ? value : local;
  const submitBlocked =
    disabled === true
      ? true
      : typeof disabled === "boolean"
        ? submitDisabled
        : derived(() => Boolean(unwrap(disabled)) || Boolean(unwrap(submitDisabled)));
  const blocked = () =>
    Boolean(unwrap(disabled)) || Boolean(unwrap(readOnly)) || Boolean(unwrap(submitDisabled));
  const hasTriggers = triggers.length > 0;
  // Ids only exist where the suggestion list needs them, so plain composers render as before.
  const baseId = hasTriggers ? elementId("prompt-input") : "";
  const listId = `${baseId}-suggestions`;
  let surface: HTMLElement | undefined;
  let field: HTMLTextAreaElement | undefined;
  let submitButton: HTMLButtonElement | undefined;
  let keyboard: KeyboardEvent | undefined;
  let beforeEdit:
    | { value: string; start: number; end: number; direction: "forward" | "backward" | "none" }
    | undefined;
  let alive = true;
  context.onCleanup(() => {
    alive = false;
  });
  const resize = () => {
    if (!field?.isConnected) return;
    field.style.height = "auto";
    field.style.height = `${field.scrollHeight}px`;
  };

  // The trigger occurrence under the caret, and the one the reader dismissed.
  const match = signal<ActiveTrigger | null>(null);
  let dismissed: { index: number; char: string } | null = null;
  const items = signal<readonly ComposerSuggestion[]>([]);
  const loading = signal(false);
  const settled = signal(false);
  const picked = signal<string | null>(null);
  const domVersion = hasTriggers ? signal(0) : undefined;
  const evaluate = (fromPaste = false) => {
    if (!triggers.length) return;
    const element = field;
    const usable =
      element &&
      element.isConnected &&
      activeElementInRoot(element) === element &&
      !unwrap(disabled) &&
      !unwrap(readOnly);
    const found =
      usable && element.selectionStart === element.selectionEnd
        ? findComposerTrigger(element.value, element.selectionStart, triggers)
        : null;
    const trigger = found ? triggers.find((candidate) => candidate.char === found.char) : undefined;
    let next: ActiveTrigger | null = found && trigger ? { ...found, trigger } : null;
    if (dismissed && (!next || next.index !== dismissed.index || next.char !== dismissed.char))
      dismissed = null;
    // A paste never opens a list; it dismisses the occurrence it lands in.
    if (next && fromPaste && !sameMatch(match.value, next)) dismissed = next;
    if (next && dismissed) next = null;
    if (!sameMatch(match.value, next)) {
      if (match.value?.index !== next?.index || match.value?.char !== next?.char)
        picked.value = null;
      match.value = next;
    }
  };
  const close = () => {
    if (match.value) dismissed = { index: match.value.index, char: match.value.char };
    match.value = null;
  };

  // Lookup: a synchronous result re-runs when Signals the host read change; a late result is dropped.
  let lookup: AbortController | undefined;
  context.effect(() => {
    const active = match.value;
    lookup?.abort();
    lookup = undefined;
    if (!active || unwrap(active.trigger.disabled ?? false)) {
      items.value = [];
      loading.value = false;
      settled.value = false;
      return;
    }
    const controller = new AbortController();
    lookup = controller;
    const result = active.trigger.suggest(active.query, { signal: controller.signal });
    if (typeof (result as PromiseLike<unknown>).then !== "function") {
      items.value = result as readonly ComposerSuggestion[];
      loading.value = false;
      settled.value = true;
      return;
    }
    loading.value = true;
    settled.value = false;
    void Promise.resolve(result).then(
      (list) => {
        if (!alive || lookup !== controller) return;
        items.value = list;
        loading.value = false;
        settled.value = true;
      },
      () => {
        if (!alive || lookup !== controller) return;
        items.value = [];
        loading.value = false;
        settled.value = true;
      },
    );
  });
  context.onCleanup(() => lookup?.abort());

  const enabledItems = () => items.value.filter((item) => !item.disabled);
  const activeId = derived(() => {
    const list = enabledItems();
    return (list.find((item) => item.id === picked.value) ?? list[0])?.id;
  });
  const emptyMessage = derived(() => match.value?.trigger.emptyMessage);
  const showEmpty = derived(
    () => settled.value && items.value.length === 0 && emptyMessage.value !== undefined,
  );
  const open = derived(
    () =>
      match.value !== null &&
      !unwrap(match.value.trigger.disabled ?? false) &&
      (items.value.length > 0 || loading.value || showEmpty.value),
  );
  const listbox: ReturnType<typeof createListbox<string>> | undefined = hasTriggers
    ? createListbox({
        id: baseId,
        focus: "virtual",
        loop: true,
        highlighted: picked,
        get controller() {
          return field;
        },
        items: () =>
          items.value.flatMap((item) => {
            const el = field && elementByIdInRoot(field, listbox!.idForKey(item.id));
            return el ? [{ key: item.id, label: item.label, disabled: item.disabled, el }] : [];
          }),
      })
    : undefined;
  if (listbox) {
    context.onCleanup(listbox.dispose);
    context.effect(() => {
      void items.value;
      void open.value;
      queueMicrotask(() => {
        if (alive) domVersion!.value++;
      });
    });
  }
  const popup = hasTriggers
    ? createPopup({
        getOpen: () => open.value,
        anchor: () => surface ?? null,
        side: suggestionSide,
        align: "start",
        requestClose: close,
      })
    : undefined;
  if (popup) context.onCleanup(open.subscribe(() => popup.sync()));
  const announcement = derived(() => {
    if (!open.value) return "";
    if (loading.value) return unwrap(loadingMessage);
    if (showEmpty.value) return emptyMessage.value ?? "";
    const count = items.value.length;
    const label = match.value!.trigger.label;
    return (
      words.value?.suggestionCount?.(label, count) ??
      `${label}: ${count} ${count === 1 ? "suggestion" : "suggestions"}`
    );
  });

  const write = (
    text: string,
    reason: PromptInputValueChangeReason,
    event?: Event,
    source?: "agent",
  ) => {
    if (
      unwrap(disabled) ||
      unwrap(readOnly) ||
      field?.matches(":disabled") ||
      text === unwrap(current) ||
      (controlled && !onValueChange)
    )
      return false;
    const details = createChangeDetails(reason, event, source);
    onValueChange?.(text, details);
    if (details.canceled) return false;
    if (!controlled) local.value = text;
    return true;
  };
  const binding: PromptInputController = {
    getValue: () => unwrap(current),
    setValue: (text, options) => write(text, options?.reason ?? "imperative", options?.event),
    clear: () => write("", "imperative"),
    focus() {
      if (!field?.isConnected || unwrap(disabled) || field.matches(":disabled")) return false;
      if (activeElementInRoot(field) === field) {
        evaluate();
        return false;
      }
      field.focus();
      const focused = activeElementInRoot(field) === field;
      if (focused) evaluate();
      return focused;
    },
  };
  context.onCleanup(promptInputController.bind(controller, binding));
  const accept = (suggestion: ComposerSuggestion, event: Event) => {
    const active = match.value;
    const element = field;
    if (
      !active ||
      !element ||
      suggestion.disabled ||
      unwrap(disabled) ||
      unwrap(readOnly) ||
      (controlled && !onValueChange)
    )
      return;
    const previous = {
      start: element.selectionStart,
      end: element.selectionEnd,
      direction: element.selectionDirection,
    };
    const next = insertComposerSuggestion(element.value, active, suggestion);
    if (next.text !== unwrap(current) && !write(next.text, "suggestion-accept", event)) return;
    if (unwrap(current) !== next.text) {
      element.value = unwrap(current);
      element.setSelectionRange(previous.start, previous.end, previous.direction);
      resize();
      return;
    }
    element.value = next.text;
    element.setSelectionRange(next.caret, next.caret);
    resize();
    match.value = null;
    dismissed = null;
    evaluate();
    active.trigger.onAccept?.(suggestion);
  };
  const reveal = (key: string) => {
    queueMicrotask(() => {
      if (!alive || !field) return;
      elementByIdInRoot(field, listbox!.idForKey(key))?.scrollIntoView?.({ block: "nearest" });
    });
  };
  const keydown = (event: KeyboardEvent) => {
    if (event.isComposing || event.keyCode === 229) return;
    if (open.value) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        picked.value = activeId.value ?? null;
        const Keyboard = field!.ownerDocument.defaultView!.KeyboardEvent;
        const navigation = new Keyboard("keydown", { key: event.key, cancelable: true });
        event.preventDefault();
        if (listbox?.keydown(navigation) && picked.value !== null) reveal(picked.value);
        return;
      }
      if ((event.key === "Enter" || event.key === "Tab") && !event.altKey) {
        const chosen = enabledItems().find((item) => item.id === activeId.value);
        if (chosen) {
          event.preventDefault();
          accept(chosen, event);
          return;
        }
      }
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
    }
    if (event.key !== "Enter" || submitOn === "none" || event.altKey) return;
    const modifier = event.metaKey || event.ctrlKey;
    const wanted = submitOn === "enter" ? !event.shiftKey && !modifier : modifier;
    if (!wanted) return;
    event.preventDefault();
    if (blocked()) return;
    const form = field?.form;
    if (form && submitButton) form.requestSubmit(submitButton);
  };

  const parts = context.parts;
  const {
    parts: [attachments, trailing, hint, submitContent],
    rest: leading,
  } = takeParts(
    children,
    PromptInputAttachments,
    PromptInputTrailing,
    PromptInputHint,
    PromptInputSubmitContent,
  );
  // An author's own id on the hint part wins; the textarea references whichever id it has.
  const hintId = hint.length
    ? (((hint[0] as { props: Props }).props.id as string | undefined) ??
      elementId("prompt-input-hint"))
    : undefined;
  const inputRef = (textarea: HTMLTextAreaElement) => {
    field = textarea;
    const stop = context.effect(() => {
      unwrap(current);
      resize();
      // Text the host changed (a cleared draft, a removed reference) moves the occurrence too.
      queueMicrotask(() => {
        if (alive) evaluate();
      });
    });
    const stopState = context.effect(() => {
      if (unwrap(disabled) || unwrap(readOnly)) match.value = null;
    });
    const onResizeInput = () => resize();
    textarea.addEventListener("input", onResizeInput);
    const view = textarea.ownerDocument.defaultView;
    let observedWidth: number | undefined;
    let resizeFrame: number | undefined;
    const observer = view?.ResizeObserver
      ? new view.ResizeObserver((entries) => {
          const width = entries[0]!.contentRect.width;
          if (observedWidth === width) return;
          observedWidth = width;
          if (resizeFrame !== undefined) return;
          resizeFrame = view.requestAnimationFrame(() => {
            resizeFrame = undefined;
            resize();
          });
        })
      : undefined;
    observer?.observe(textarea);
    queueMicrotask(() => {
      if (textarea.isConnected) resize();
    });
    textarea.defaultValue = controlled ? unwrap(current) : initial;
    let form: HTMLFormElement | null = null;
    let mounted = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Native reset restores local initial state; a controlled owner keeps its value.
    const reset = (event: Event) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!alive || event.defaultPrevented) return;
        if (!controlled) local.value = initial;
        textarea.value = unwrap(current);
        match.value = null;
        resize();
      }, 0);
    };
    queueMicrotask(() => {
      if (!mounted) return;
      form = textarea.form;
      form?.addEventListener("reset", reset);
    });
    return () => {
      mounted = false;
      stop();
      stopState();
      clearTimeout(timer);
      form?.removeEventListener("reset", reset);
      textarea.removeEventListener("input", onResizeInput);
      observer?.disconnect();
      if (resizeFrame !== undefined) view?.cancelAnimationFrame(resizeFrame);
      field = undefined;
    };
  };
  const attributes = partAttributes([parts.root, ref], props);
  return (
    <form
      {...props}
      {...attributes}
      className={className}
      onSubmit={onSubmit}
      ref={[
        parts.root,
        ref,
        (element: HTMLElement) =>
          bindAgentActions(element, parts.root, {
            setValue: (next) =>
              typeof next === "string" && write(next, "imperative", undefined, "agent"),
            clear: () => write("", "imperative", undefined, "agent"),
            focus: binding.focus,
          }),
      ]}
    >
      <composer.Provider value={parts}>
        <div
          ref={[
            parts.surface,
            (element: HTMLElement) => {
              surface = element;
              return () => {
                if (surface === element) surface = undefined;
              };
            },
          ]}
        >
          <composer.Lift>{attachments}</composer.Lift>
          <div ref={parts.field}>
            <textarea
              data-chat-input
              name="message"
              rows={1}
              value={current}
              placeholder={
                placeholder ?? derived(() => words.value?.placeholder ?? "Write a message…")
              }
              aria-label={derived(() => words.value?.input ?? "Message")}
              aria-describedby={hintId}
              aria-autocomplete={hasTriggers ? "list" : undefined}
              aria-haspopup={hasTriggers ? "listbox" : undefined}
              aria-controls={
                hasTriggers ? derived(() => (open.value ? listId : undefined)) : undefined
              }
              aria-activedescendant={
                hasTriggers
                  ? derived(
                      () => (
                        domVersion!.value,
                        open.value && activeId.value !== undefined
                          ? listbox!.activeId(activeId.value)
                          : undefined
                      ),
                    )
                  : undefined
              }
              disabled={disabled}
              readOnly={readOnly}
              onBeforeInput={(event: Event) => {
                const element = event.currentTarget as HTMLTextAreaElement;
                beforeEdit = {
                  value: element.value,
                  start: element.selectionStart,
                  end: element.selectionEnd,
                  direction: element.selectionDirection,
                };
              }}
              onInput={(event: Event) => {
                const element = event.currentTarget as HTMLTextAreaElement;
                const text = element.value;
                onInput?.(event);
                const original =
                  keyboard && event.timeStamp - keyboard.timeStamp < 750 ? keyboard : event;
                keyboard = undefined;
                const accepted = !event.defaultPrevented && write(text, "input-edit", original);
                const actual = unwrap(current);
                if (element.value !== actual) {
                  element.value = actual;
                  if (beforeEdit && (!accepted || beforeEdit.value === actual))
                    element.setSelectionRange(
                      beforeEdit.start,
                      beforeEdit.end,
                      beforeEdit.direction,
                    );
                }
                beforeEdit = undefined;
                resize();
                evaluate((event as InputEvent).inputType === "insertFromPaste");
              }}
              onKeyDown={(event: KeyboardEvent) => {
                keyboard = event;
                keydown(event);
                if (event.defaultPrevented) keyboard = undefined;
              }}
              onKeyUp={(event: KeyboardEvent) => {
                if (
                  ["ArrowLeft", "ArrowRight", "Home", "End", "PageUp", "PageDown"].includes(
                    event.key,
                  )
                )
                  evaluate();
                else if (!open.value && (event.key === "ArrowUp" || event.key === "ArrowDown"))
                  evaluate();
              }}
              onPointerUp={() => evaluate()}
              onSelect={() => evaluate()}
              onFocus={() => evaluate()}
              onBlur={() => {
                match.value = null;
              }}
              ref={[parts.input, inputRef]}
            />
          </div>
          <div ref={parts.actions}>
            {leading}
            <composer.Lift>{trailing}</composer.Lift>
            <button
              type="submit"
              disabled={submitBlocked}
              aria-label={derived(() => words.value?.submit ?? "Send")}
              ref={[
                parts.submit,
                (element: HTMLButtonElement) => {
                  submitButton = element;
                },
              ]}
            >
              {submitContent.length ? (
                <composer.Lift>{submitContent}</composer.Lift>
              ) : (
                <Icon name="arrow-up" />
              )}
            </button>
          </div>
        </div>
        {hasTriggers ? (
          <Fragment>
            <div
              popover="manual"
              data-open={derived(() => (open.value ? "" : undefined))}
              data-closed={derived(() => (open.value ? undefined : ""))}
              ref={[parts.suggestions, popup!.attach]}
            >
              <div
                id={listId}
                role="listbox"
                aria-label={derived(
                  () => match.value?.trigger.label ?? words.value?.suggestions ?? "Suggestions",
                )}
                ref={parts.suggestionList}
              >
                {keyed(
                  items,
                  (item) => item.id,
                  (item) => {
                    let pointer: PointerEvent | undefined;
                    return (
                      <div
                        id={listbox!.idForKey(item.value.id)}
                        role="option"
                        aria-selected={derived(() => String(activeId.value === item.value.id))}
                        aria-disabled={derived(() => (item.value.disabled ? "true" : undefined))}
                        // Keep focus in the textarea; a pointer choice does not blur it.
                        onPointerDown={(event: PointerEvent) => {
                          pointer = event;
                        }}
                        onMouseDown={(event: MouseEvent) => event.preventDefault()}
                        onClick={(event: MouseEvent) => {
                          const origin =
                            event.detail !== 0 &&
                            pointer &&
                            event.timeStamp - pointer.timeStamp < 750
                              ? pointer
                              : event;
                          pointer = undefined;
                          accept(item.value, origin);
                        }}
                        ref={parts.suggestion}
                      >
                        {derived(() =>
                          item.value.leading !== undefined && item.value.leading !== null ? (
                            <span ref={parts.suggestionLeading}>{item.value.leading}</span>
                          ) : null,
                        )}
                        <span ref={parts.suggestionCopy}>
                          <span ref={parts.suggestionLabel}>{derived(() => item.value.label)}</span>
                          <span
                            hidden={derived(() => !item.value.description)}
                            ref={parts.suggestionDescription}
                          >
                            {derived(() => item.value.description ?? "")}
                          </span>
                        </span>
                        <span hidden={derived(() => !item.value.meta)} ref={parts.suggestionMeta}>
                          {derived(() => item.value.meta ?? "")}
                        </span>
                      </div>
                    );
                  },
                )}
              </div>
              <p
                hidden={derived(() => !loading.value && !showEmpty.value)}
                ref={parts.suggestionStatus}
              >
                {derived(() =>
                  loading.value ? unwrap(loadingMessage) : (emptyMessage.value ?? ""),
                )}
              </p>
            </div>
            <span role="status" aria-live="polite" ref={parts.announcement}>
              {announcement}
            </span>
          </Fragment>
        ) : null}
        <composer.Lift>
          <composerHint.Provider value={hintId}>{hint}</composerHint.Provider>
        </composer.Lift>
      </composer.Provider>
    </form>
  );
}

PromptInput.meta = {
  name: "prompt-input",
  agent: ["setValue", "clear", "focus"],
  parts: [
    "root",
    "surface",
    "attachments",
    "field",
    "input",
    "hint",
    "actions",
    "trailing",
    "submit",
    "submitContent",
    "suggestions",
    "suggestionList",
    "suggestion",
    "suggestionLeading",
    "suggestionCopy",
    "suggestionLabel",
    "suggestionDescription",
    "suggestionMeta",
    "suggestionStatus",
    "announcement",
  ],
  style: defineStyleProps(promptInputOptions, {
    defaults: { layout: "stacked", surface: "default" },
  }),
} as const;

/** Draft attachments belong to the same writing surface; upload ownership stays with the host. */
export function PromptInputAttachments(props: PartProps) {
  return composer.lifted("attachments", "div", props);
}
/**
 * Choices the draft is submitted with (model, project, priority) beside the send action, usually
 * host-controlled Selects; options and state belong to the host.
 */
export function PromptInputTrailing(props: PartProps) {
  return composer.lifted("trailing", "div", props);
}
/** Supporting instructions below the writing surface; the textarea is described by it. */
export function PromptInputHint(props: PartProps) {
  const id = useContext(composerHint) as string | undefined;
  return composer.lifted("hint", "span", { id, ...props });
}
/** Visible send content; the accessible name always comes from `labels.submit`. */
export function PromptInputSubmitContent(props: PartProps) {
  return composer.lifted("submitContent", "span", props);
}
