import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { Badge, Button, MetaRow, Stack } from "meowtail";
import {
  ComposerPanel,
  PromptInputHint,
  PromptInputSubmitContent,
  PromptInputTrailing,
  ComposerPanelMeta,
} from "meowtail/chat";
import { Icon } from "meowtail/icons";
import { MetaRowItem, MetaRowLabel, MetaRowIcon, MetaRowProgress } from "meowtail";
import { Measure } from "./specimen";

export const ComposerPanelStory = defineStory({
  id: "composer-panel",
  title: "Composer Panel · Surface and meta",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "ComposerPanel",
  variant: "Editor, action rail and facts",
  description:
    "ComposerPanel adds a page-level details row under the writing surface, beside the keyboard hint.",
  covers: ["ComposerPanel default", "ComposerPanel external hint", "ComposerPanel meta row"],
  render: () => (
    <Measure width="content">
      <Stack gap="panel">
        <Stack gap="group">
          <strong>Default panel</strong>
          <span>
            Draft and actions share one writing surface. Supporting instructions and page facts stay
            below its edge.
          </span>
        </Stack>
        <ComposerPanel
          labels={{ input: "Message", submit: "Send message" }}
          value="Continue — I'm wondering whether the component set is still too thin, especially for containers."
          placeholder="Continue, type a message…"
        >
          <PromptInputHint id="panel-composer-hint">
            Enter for a new line · Use Send to submit
          </PromptInputHint>
          <PromptInputSubmitContent>
            <Icon name="arrow-up" />
          </PromptInputSubmitContent>
          <PromptInputTrailing>
            <Button variant="quiet" size="icon" aria-label="Auto review">
              <Icon name="shield-check" />
            </Button>
            <Button variant="quiet" size="small">
              DeepSeek-V4.1-Flash <Badge tone="accent">1017</Badge>
            </Button>
          </PromptInputTrailing>
          <ComposerPanelMeta>
            <MetaRow align="center">
              <MetaRowItem>
                <MetaRowIcon>{<Icon name="refresh-cw" />}</MetaRowIcon>
                <MetaRowLabel>{"7 turns 162 steps"}</MetaRowLabel>
              </MetaRowItem>
              <MetaRowItem>
                <MetaRowLabel>{"219 tok/s"}</MetaRowLabel>
              </MetaRowItem>
              <MetaRowProgress value={45} aria-label={"Cache progress"} />
            </MetaRow>
          </ComposerPanelMeta>

          <Button variant="quiet" size="icon" aria-label="Add">
            <Icon name="plus" />
          </Button>
        </ComposerPanel>
      </Stack>
    </Measure>
  ),
});
