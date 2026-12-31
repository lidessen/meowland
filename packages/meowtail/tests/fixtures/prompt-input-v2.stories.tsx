import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  AssistantView,
  PromptInput,
  createChatComposerController,
  type AssistantDraft,
  type ComposerTrigger,
} from "meowtail/chat";
import { Button } from "meowtail";

export const PromptInputV2Story = defineStory({
  id: "chat-composer-v2",
  title: "Composer · controlled edits and reset",
  component: "PromptInput",
  render() {
    const value = signal(""),
      veto = signal(false),
      ignore = signal(false),
      changes = signal("None"),
      accepted = signal(0),
      inputs = signal(0),
      submits = signal(0);
    const controlled = signal("Controlled");
    const localChanges = signal(0),
      controlledChanges = signal(0);
    const controller = createChatComposerController();
    const triggers: readonly ComposerTrigger[] = [
      {
        char: "@",
        label: "People",
        suggest: () => [{ id: "alex", label: "Alex" }],
        onAccept: () => {
          accepted.value++;
        },
      },
    ];
    return (
      <div>
        <Button
          id="toggle-veto"
          onAction={() => {
            veto.value = !veto.value;
          }}
        >
          Toggle veto
        </Button>
        <Button
          id="toggle-ignore"
          onAction={() => {
            ignore.value = !ignore.value;
          }}
        >
          Toggle ignore
        </Button>
        <Button
          id="controller-set"
          onAction={() => {
            controller.setValue("Controller draft");
          }}
        >
          Controller set
        </Button>
        <PromptInput
          labels={{ input: "Veto draft" }}

          value={value}
          controller={controller}
          triggers={triggers}
          submitOn="enter"
          onSubmit={(event) => {
            event.preventDefault();
            submits.value++;
          }}
          onInput={() => {
            inputs.value++;
          }}
          onValueChange={(next, details) => {
            changes.value = `${details.reason}:${details.source}`;
            if (veto.value) details.cancel();
            else if (!ignore.value) value.value = next;
          }}
        />
        <PromptInput
          labels={{ input: "Local reset" }}

          defaultValue="Initial"
          onValueChange={(_next) => {
            changes.value = "local-change";
            localChanges.value++;
          }}
        >
          <button type="reset">Reset local</button>
        </PromptInput>
        <PromptInput
          labels={{ input: "Controlled reset" }}

          value={controlled}
          onValueChange={(next) => {
            controlled.value = next;
            changes.value = "controlled-change";
            controlledChanges.value++;
          }}
        >
          <button type="reset">Reset controlled</button>
        </PromptInput>
        <PromptInput
          labels={{ input: "Canceled reset" }}

          defaultValue="Initial"
          onReset={(event: Event) => event.preventDefault()}
        >
          <button type="reset">Reset canceled</button>
        </PromptInput>
        <output aria-label="Change receipt">{changes}</output>
        <output aria-label="Accept count">{accepted}</output>
        <output aria-label="Input count">{inputs}</output>
        <output aria-label="Submit count">{submits}</output>
        <output aria-label="Local change count">{localChanges}</output>
        <output aria-label="Controlled change count">{controlledChanges}</output>
      </div>
    );
  },
});
export const AssistantSuggestionStory = defineStory({
  id: "assistant-suggestion-v2",
  title: "Assistant · accepted suggestion",
  component: "AssistantView",
  render() {
    const draft = signal<AssistantDraft>({ text: "", attachments: [] });
    const accepted = signal(0),
      submitted = signal("");
    return (
      <div>
        <AssistantView
          messages={[]}
          draft={draft}
          onDraftChange={(next) => {
            draft.value = next;
          }}
          onSubmit={(snapshot) => {
            submitted.value = snapshot.text;
            return { accepted: true };
          }}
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
        <output aria-label="Assistant draft">{derived(() => draft.value.text)}</output>
        <output aria-label="Assistant accepted">{accepted}</output>
        <output aria-label="Assistant submitted">{submitted}</output>
      </div>
    );
  },
});
