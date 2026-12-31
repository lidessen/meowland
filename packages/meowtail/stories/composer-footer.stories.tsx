import { h, type Child } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  Select,
  SelectContent,
  SelectIndicator,
  SelectList,
  SelectTrigger,
  SelectValue,
  Inline,
  Stack,
} from "meowtail";
import {
  Attachments,
  PromptInput,
  ChatStatus,
  PromptInputHint,
  PromptInputTrailing,
  PromptInputAttachments,
} from "meowtail/chat";
import { Icon } from "meowtail/icons";
import { Measure } from "./specimen";

export const ComposerFooterStory = defineStory({
  id: "composer-footer",
  title: "Prompt Input · Model choice and keyboard hint",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "PromptInput",
  variant: "Stacked footer allocation",
  description:
    "Model choice and a keyboard hint around the writing surface; the hint sits outside its rounded edge.",
  covers: ["stacked hint with trailing", "long model and status", "draft and focus", "attachments"],
  render() {
    const draft = signal("");
    const trailing = signal<Child>(<ChatStatus presence="idle">No model connected</ChatStatus>);
    const attachmentsHidden = signal(true);
    const helpCount = signal(0);
    const sentCount = signal(0);
    return (
      <Measure width="content">
        <Stack gap="panel">
          <h2>Stacked composer footer</h2>
          <Inline wrap gap="group">
            <Button
              variant="quiet"
              onClick={() => {
                trailing.value = <ChatStatus presence="idle">No model connected</ChatStatus>;
              }}
            >
              Disconnected model
            </Button>
            <Button
              variant="quiet"
              onClick={() => {
                trailing.value = (
                  <ChatStatus presence="waiting">
                    No model connection is available for the currently selected workspace and
                    provider profile
                  </ChatStatus>
                );
              }}
            >
              Long status
            </Button>
            <Button
              variant="quiet"
              onClick={() => {
                trailing.value = (
                  <Select
                    aria-label="Model"
                    defaultValue="long"
                    items={[
                      {
                        value: "long",
                        label:
                          "AnUnbrokenProviderAndModelIdentifierThatStillNeedsAReachableSelector",
                      },
                    ]}
                  >
                    <SelectTrigger>
                      <SelectValue />
                      <SelectIndicator />
                    </SelectTrigger>
                    <SelectContent side="top">
                      <SelectList />
                    </SelectContent>
                  </Select>
                );
              }}
            >
              Long model name
            </Button>
            <Button
              variant="quiet"
              onClick={() => {
                attachmentsHidden.value = !attachmentsHidden.value;
              }}
            >
              Toggle attachments
            </Button>
          </Inline>
          <PromptInput
            labels={{ input: "Footer draft", submit: "Send draft" }}
            value={draft}

            onValueChange={(next) => {
              draft.value = next;
            }}
            onSubmit={(event) => {
              event.preventDefault();
              sentCount.value++;
            }}
          >
            <PromptInputHint id="stacked-footer-hint">
              {[
                "Enter for a new line · Use Send to submit. ",
                <a
                  href="#footer-help"
                  onClick={(event: MouseEvent) => {
                    event.preventDefault();
                    helpCount.value++;
                  }}
                >
                  Keyboard help
                </a>,
              ]}
            </PromptInputHint>
            <PromptInputTrailing>{trailing}</PromptInputTrailing>
            <PromptInputAttachments>
              <div hidden={attachmentsHidden}>
                <Attachments
                  items={[
                    {
                      id: "notes",
                      name: "footer-notes.md",
                      mediaType: "text/markdown",
                      url: "data:text/plain,Local%20fixture",
                    },
                  ]}
                />
              </div>
            </PromptInputAttachments>

            <Button variant="quiet" size="icon" aria-label="Attach files">
              <Icon name="plus" />
            </Button>
          </PromptInput>
          <p id="footer-help">
            Help opened: {helpCount}. Submissions: {sentCount}.
          </p>
        </Stack>
      </Measure>
    );
  },
});
