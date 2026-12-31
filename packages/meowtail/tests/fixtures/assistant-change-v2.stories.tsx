import { h } from "meowjsx";
import { mapSignal, signal, type ReadableSignal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import { createJsonView, parseJsonView } from "meowjsx/json";
import { createMeowtailCatalog } from "meowtail/json";
import { AssistantView } from "meowtail/chat";
import { Button } from "meowtail";

export const AssistantChangeStory = defineStory({
  id: "assistant-change-v2",
  title: "Assistant · cancelable draft and choices",
  component: "AssistantView",
  render() {
    const vetoDraft = signal(false),
      vetoChoices = signal(true),
      receipt = signal("None"),
      accepted = signal(0);
    const mounted = signal(true);
    return (
      <div>
        <Button
          id="veto-draft"
          onAction={() => {
            vetoDraft.value = !vetoDraft.value;
          }}
        >
          Toggle draft veto
        </Button>
        <Button
          id="veto-choices"
          onAction={() => {
            vetoChoices.value = !vetoChoices.value;
          }}
        >
          Toggle choice veto
        </Button>
        <button
          id="unmount-assistant"
          type="button"
          onClick={() => {
            mounted.value = false;
          }}
        >
          Unmount assistant
        </button>
        {mapSignal(mounted, (shown) =>
          shown ? (
            <AssistantView
              messages={[]}
              defaultDraft={{ text: "", attachments: [] }}
              models={[
                { value: "fast", label: "Fast" },
                { value: "accurate", label: "Accurate" },
              ]}
              reasoningOptions={[
                { value: "quick", label: "Quick" },
                { value: "deep", label: "Deep" },
              ]}
              onDraftChange={(_draft, details) => {
                receipt.value = `draft:${details.reason}:${details.source}`;
                if (vetoDraft.value) details.cancel();
              }}
              onModelChange={(_value, details) => {
                receipt.value = `model:${details.reason}:${details.source}`;
                if (vetoChoices.value) details.cancel();
              }}
              onReasoningChange={(_value, details) => {
                receipt.value = `reasoning:${details.reason}:${details.source}`;
                if (vetoChoices.value) details.cancel();
              }}
              onSubmit={() => ({ accepted: true })}
              composerTriggers={[
                {
                  char: "@",
                  label: "People",
                  suggest: () => [{ id: "alex", label: "Alex" }],
                  onAccept: () => {
                    accepted.value++;
                  },
                },
              ]}
            />
          ) : null,
        )}
        <output aria-label="Assistant receipt">{receipt}</output>
        <output aria-label="Assistant accept count">{accepted}</output>
      </div>
    );
  },
});

export const AssistantJsonChangeStory = defineStory({
  id: "assistant-json-change-v2",
  title: "Assistant · JSON change details",
  component: "AssistantView",
  render() {
    const draft = signal<import("meowtail/chat").AssistantDraft>({ text: "", attachments: [] });
    const model = signal("fast");
    const receipt = signal("None");
    const catalog = createMeowtailCatalog();
    const view = parseJsonView(
      {
        component: "AssistantView",
        props: {
          messages: [],
          draft: { $binding: "draft" },
          onDraftChange: { $action: "draft" },
          models: [
            { value: "fast", label: "Fast" },
            { value: "accurate", label: "Accurate" },
          ],
          model: { $binding: "model" },
          onModelChange: { $action: "model" },
        },
      },
      catalog,
    );
    const child = createJsonView(view, {
      catalog,
      bindings: new Map<string, ReadableSignal<unknown>>([
        ["draft", draft],
        ["model", model],
      ]),
      actions: new Map<string, (...args: unknown[]) => unknown>([
        [
          "draft",
          (...args: unknown[]) => {
            const change = args[0] as {
              value: import("meowtail/chat").AssistantDraft;
              reason: string;
              source: string;
            };
            draft.value = change.value;
            receipt.value = `draft:${change.reason}:${change.source}`;
          },
        ],
        [
          "model",
          (...args: unknown[]) => {
            const change = args[0] as { value: string; reason: string; source: string };
            model.value = change.value;
            receipt.value = `model:${change.reason}:${change.source}`;
          },
        ],
      ]),
    });
    return (
      <div>
        {child}
        <output aria-label="JSON receipt">{receipt}</output>
      </div>
    );
  },
});

export const AssistantAsyncAttachmentStory = defineStory({
  id: "assistant-async-attachment-v2",
  title: "Assistant · pending host attachment",
  component: "AssistantView",
  render() {
    const receipt = signal("None");
    let finish: (() => void) | undefined;
    return (
      <div>
        <button id="finish-attachment" type="button" onClick={() => finish?.()}>
          Finish attachment
        </button>
        <AssistantView
          messages={[]}
          defaultDraft={{ text: "", attachments: [] }}
          onDraftChange={(_value, details) => {
            receipt.value = `${details.reason}:${details.source}`;
          }}
          onAttach={(files) =>
            new Promise((resolve) => {
              finish = () =>
                resolve(
                  files.map((file) => ({
                    id: file.name,
                    name: file.name,
                    mediaType: file.type,
                    sizeBytes: file.size,
                    url: "data:text/plain,ready",
                  })),
                );
            })
          }
        />
        <output aria-label="Async attachment receipt">{receipt}</output>
      </div>
    );
  },
});

export const AssistantIgnoredEditStory = defineStory({
  id: "assistant-ignored-edit-v2",
  title: "Assistant · ignored edit during submission",
  component: "AssistantView",
  render() {
    const draft = signal<import("meowtail/chat").AssistantDraft>({ text: "", attachments: [] });
    const ignore = signal(false);
    let finish: (() => void) | undefined;
    return (
      <div>
        <button
          id="ignore-edit"
          type="button"
          onClick={() => {
            ignore.value = true;
          }}
        >
          Ignore edits
        </button>
        <button id="finish-submit" type="button" onClick={() => finish?.()}>
          Finish submit
        </button>
        <AssistantView
          messages={[]}
          draft={draft}
          onDraftChange={(next, details) => {
            if (!(ignore.value && details.reason === "input-edit")) draft.value = next;
          }}
          onSubmit={() =>
            new Promise((resolve) => {
              finish = () => resolve({ accepted: true });
            })
          }
        />
      </div>
    );
  },
});
