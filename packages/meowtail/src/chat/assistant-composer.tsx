import { h, type Context, type Props } from "meowjsx";
import { derived, isSignal, signal, unwrap } from "meowjsx/signal";
// Fragment is required by the classic JSX transform for conditional attachment controls.
// eslint-disable-next-line no-unused-vars
import { Fragment } from "meowjsx";
import {
  PromptInput,
  PromptInputAttachments,
  PromptInputHint,
  PromptInputTrailing,
  createChatComposerController,
} from "./prompt-input";
import type { AssistantViewBinding } from "./assistant-controller";
import { Attachments } from "./attachments";
import { Button } from "../components/button";
import {
  Select,
  SelectContent,
  SelectIndicator,
  SelectList,
  SelectTrigger,
  SelectValue,
} from "../components/select";
import { Icon } from "../icons/icon";
import { consumeAssistantDraft, snapshotAssistantDraft } from "./assistant-draft";
import { createChangeDetails, type ChangeDetails } from "../shared/change-details";
import {
  assistantCopy as defaultAssistantCopy,
  type AssistantDraft,
  type AssistantDraftChangeReason,
  type AssistantViewProps,
} from "./assistant-types";

/** What the composer contributes to an AssistantView controller. */
export type AssistantComposerBinding = Omit<AssistantViewBinding, "scrollToEnd">;

interface AssistantComposerProps extends Props {
  options: AssistantViewProps;
  /** Hands the view the composer's draft and choice methods; called once during setup. */
  bind?: (binding: AssistantComposerBinding) => void;
}

/**
 * @keyboard ArrowDown, ArrowUp | Move the highlighted suggestion while the list is open.
 * @keyboard Enter, Tab | Accept an available suggestion while the list is open.
 * @keyboard Escape | Close the open suggestions.
 * @keyboard Enter | Request submission of the draft when no modifier is pressed and no suggestion is accepted.
 * @keyboard Enter, Space | Activate the focused attachment button to open the file picker when available.
 */
export function AssistantComposer(
  { options, children, bind }: AssistantComposerProps,
  context: Context<typeof AssistantComposer>,
) {
  const assistantCopy = derived(() => ({ ...defaultAssistantCopy, ...unwrap(options.labels) }));
  const controlled = options.draft !== undefined;
  if (controlled && !options.onDraftChange && !unwrap(options.readOnly))
    throw new Error("A controlled Assistant draft requires onDraftChange or readOnly");
  const local = signal<AssistantDraft>(options.defaultDraft ?? { text: "", attachments: [] });
  const draft = derived(() => (controlled ? unwrap(options.draft!) : local.value));
  const text = derived(() => draft.value.text);
  const pending = signal(false);
  const attaching = signal(false);
  const feedback = signal<"" | "rejected" | "submitError" | "attachError">("");
  const disabled = derived(
    () => Boolean(unwrap(options.readOnly)) || Boolean(unwrap(options.disabled ?? false)),
  );
  const submitDisabled = derived(
    () =>
      disabled.value ||
      pending.value ||
      !options.onSubmit ||
      (!draft.value.text.trim() && !draft.value.attachments.length),
  );
  let textVersion = 0;
  let previousText = draft.value.text;
  let disposed = false;
  let fileInput: HTMLInputElement | undefined;
  let attachPointer: PointerEvent | undefined;
  let attachKey: KeyboardEvent | undefined;
  let attachOrigin: Event | undefined;
  const urls = new Set<string>();
  context.effect(() => {
    if (previousText !== draft.value.text) {
      previousText = draft.value.text;
      textVersion++;
    }
  });
  const change = (
    next: AssistantDraft,
    details: ChangeDetails<AssistantDraftChangeReason>,
    accepted = false,
  ) => {
    if ((!accepted && disabled.value) || (controlled && !options.onDraftChange)) {
      details.cancel();
      return false;
    }
    options.onDraftChange?.(next, details);
    if (details.canceled) return false;
    if (!controlled) local.value = next;
    return true;
  };
  const send = async (event: Event) => {
    event.preventDefault();
    if (pending.value || submitDisabled.value || !options.onSubmit) return;
    const snapshot = snapshotAssistantDraft(draft.value);
    const version = textVersion;
    pending.value = true;
    feedback.value = "";
    try {
      const result = await options.onSubmit(snapshot);
      if (disposed) return;
      if (result?.accepted === true) {
        change(
          consumeAssistantDraft(draft.value, snapshot, version === textVersion),
          createChangeDetails("submit-accepted"),
          true,
        );
      } else feedback.value = "rejected";
    } catch {
      if (!disposed) feedback.value = "submitError";
    } finally {
      if (!disposed) pending.value = false;
    }
  };
  const attach = async (event: Event) => {
    const input = event.currentTarget as HTMLInputElement;
    const files = [...(input.files ?? [])];
    const origin = attachOrigin;
    attachOrigin = undefined;
    input.value = "";
    if (!files.length || disabled.value || attaching.value) return;
    attaching.value = true;
    feedback.value = "";
    const created: string[] = [];
    let committed = false;
    try {
      const result = options.onAttach
        ? await options.onAttach(files)
        : files.map((file) => {
            const url = URL.createObjectURL(file);
            urls.add(url);
            created.push(url);
            return {
              id: url,
              name: file.name,
              mediaType: file.type || "application/octet-stream",
              sizeBytes: file.size,
              url,
              file,
            };
          });
      if (!disposed && result)
        committed = change(
          { ...draft.value, attachments: [...draft.value.attachments, ...result] },
          createChangeDetails("attachment-add", origin),
        );
    } catch {
      if (!disposed) feedback.value = "attachError";
    } finally {
      if (!committed)
        for (const url of created) {
          URL.revokeObjectURL(url);
          urls.delete(url);
        }
      if (!disposed) attaching.value = false;
    }
  };
  context.onCleanup(() => {
    disposed = true;
    for (const url of urls) URL.revokeObjectURL(url);
  });
  const localModel = signal(unwrap(options.models ?? [])[0]?.value ?? "");
  const localReasoning = signal(unwrap(options.reasoningOptions ?? [])[0]?.value ?? "");
  const field = createChatComposerController();
  const sameDraft = (a: AssistantDraft, b: AssistantDraft) =>
    a.text === b.text &&
    a.attachments.length === b.attachments.length &&
    a.attachments.every((item, index) => item === b.attachments[index]);
  /** One choice (model or reasoning): the same checks and callback as picking it in its Select. */
  const choose = (
    choices: AssistantViewProps["models"],
    controlled: AssistantViewProps["model"],
    local: typeof localModel,
    onChange: AssistantViewProps["onModelChange"],
  ): AssistantComposerBinding["setModel"] => {
    return (value, request, source) => {
      const choice = unwrap(choices ?? []).find((item) => item.value === value);
      if (
        !choice ||
        choice.disabled ||
        disabled.value ||
        value === unwrap(controlled ?? local) ||
        (controlled !== undefined && !onChange)
      )
        return false;
      const details = createChangeDetails(request?.reason ?? "imperative", request?.event, source);
      onChange?.(value, details);
      if (details.canceled) return false;
      if (controlled === undefined) local.value = value;
      return true;
    };
  };
  bind?.({
    getDraft: () => draft.value,
    setDraft(next, request, source) {
      if (sameDraft(draft.value, next)) return false;
      const previous = draft.value.text;
      const accepted = change(
        next,
        createChangeDetails(request?.reason ?? "imperative", request?.event, source),
      );
      if (accepted && draft.value.text !== previous) textVersion++;
      return accepted;
    },
    getModel: () =>
      options.models === undefined ? null : unwrap(options.model ?? localModel) || null,
    setModel: choose(options.models, options.model, localModel, options.onModelChange),
    getReasoning: () =>
      options.reasoningOptions === undefined
        ? null
        : unwrap(options.reasoning ?? localReasoning) || null,
    setReasoning: choose(
      options.reasoningOptions,
      options.reasoning,
      localReasoning,
      options.onReasoningChange,
    ),
    focus: () => field.focus(),
  });
  const modelsLive =
    options.models !== undefined && (isSignal(options.models) || options.models.length > 0);
  const reasoningLive =
    options.reasoningOptions !== undefined &&
    (isSignal(options.reasoningOptions) || options.reasoningOptions.length > 0);
  const choices = (
    <div ref={context.parts.choices}>
      {modelsLive ? (
        <Select
          hidden={derived(() => unwrap(options.models ?? []).length === 0)}
          items={derived(() => unwrap(options.models ?? []))}
          value={options.model ?? localModel}
          aria-label={derived(() => assistantCopy.value.model)}
          onValueChange={(value, details) => {
            if (value === null) return;
            options.onModelChange?.(value, details);
            if (!details.canceled && options.model === undefined) localModel.value = value;
          }}
        >
          <SelectTrigger>
            <SelectValue />
            <SelectIndicator />
          </SelectTrigger>
          <SelectContent side="top" style={{ width: "max-content" }}>
            <SelectList />
          </SelectContent>
        </Select>
      ) : null}
      {reasoningLive ? (
        <Select
          hidden={derived(() => unwrap(options.reasoningOptions ?? []).length === 0)}
          items={derived(() => unwrap(options.reasoningOptions ?? []))}
          value={options.reasoning ?? localReasoning}
          aria-label={derived(() => assistantCopy.value.reasoning)}
          onValueChange={(value, details) => {
            if (value === null) return;
            options.onReasoningChange?.(value, details);
            if (!details.canceled && options.reasoning === undefined) localReasoning.value = value;
          }}
        >
          <SelectTrigger>
            <SelectValue />
            <SelectIndicator />
          </SelectTrigger>
          <SelectContent side="top" style={{ width: "max-content" }}>
            <SelectList />
          </SelectContent>
        </Select>
      ) : null}
      {options.composerTrailing}
      {children}
    </div>
  );
  return (
    <div ref={context.parts.root}>
      <PromptInput
        layout="bar"
        controller={field}
        value={text}
        labels={derived(() => ({
          placeholder: assistantCopy.value.placeholder,
          input: assistantCopy.value.composer,
          submit: assistantCopy.value.send,
        }))}
        disabled={disabled}
        readOnly={derived(() => Boolean(unwrap(options.readOnly)))}
        submitDisabled={submitDisabled}
        onSubmit={send}
        onValueChange={(value, details) => {
          const previous = draft.value.text;
          if (change({ ...draft.value, text: value }, details) && draft.value.text !== previous)
            textVersion++;
        }}
        submitOn="enter"
        triggers={options.composerTriggers}
      >
        <PromptInputAttachments>
          <Attachments
            hidden={derived(() => draft.value.attachments.length === 0)}
            items={derived(() =>
              draft.value.attachments.map((attachment) => ({
                ...attachment,
                onRemove: disabled.value
                  ? undefined
                  : (event: Event) =>
                      change(
                        {
                          ...draft.value,
                          attachments: draft.value.attachments.filter(
                            (item) => item.id !== attachment.id,
                          ),
                        },
                        createChangeDetails("attachment-remove", event),
                      ),
              })),
            )}
          />
        </PromptInputAttachments>
        {options.disabledReason !== undefined ? (
          <PromptInputHint>{derived(() => unwrap(options.disabledReason ?? ""))}</PromptInputHint>
        ) : null}
        <PromptInputTrailing>{choices}</PromptInputTrailing>
        {options.allowAttachments === false ? null : (
          <>
            <Button
              variant="quiet"
              size="icon"
              aria-label={derived(() => assistantCopy.value.attach)}
              disabled={derived(() => disabled.value || attaching.value)}
              onPointerDown={(event: PointerEvent) => {
                attachPointer = event;
              }}
              onKeyDown={(event: KeyboardEvent) => {
                if (event.key === "Enter" || event.key === " ") attachKey = event;
              }}
              onClick={(event: MouseEvent) => {
                if (disabled.value || attaching.value) return;
                attachOrigin =
                  event.detail === 0 && attachKey && event.timeStamp - attachKey.timeStamp < 750
                    ? attachKey
                    : event.detail !== 0 &&
                        attachPointer &&
                        event.timeStamp - attachPointer.timeStamp < 750
                      ? attachPointer
                      : event;
                attachKey = undefined;
                attachPointer = undefined;
                fileInput?.click();
              }}
            >
              <Icon name="paperclip" />
            </Button>
            <input
              type="file"
              multiple
              hidden
              onChange={attach}
              onCancel={() => {
                attachOrigin = undefined;
              }}
              ref={[
                context.parts.file,
                (element: HTMLInputElement) => {
                  fileInput = element;
                },
              ]}
            />
          </>
        )}
      </PromptInput>
      <p role="status" hidden={derived(() => !feedback.value)} ref={context.parts.feedback}>
        {derived(() => (feedback.value ? assistantCopy.value[feedback.value] : ""))}
      </p>
    </div>
  );
}

AssistantComposer.meta = {
  name: "assistant-composer",
  parts: ["root", "choices", "feedback", "file"],
} as const;
