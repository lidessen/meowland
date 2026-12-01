import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  Badge,
  Button,
  ComposerPanel,
  Icon,
  IconButton,
  MetaRow,
  Stack,
  ChatComposerHint,
  ChatComposerSubmitContent,
  ChatComposerTrailing,
  ComposerPanelMeta,
} from "meowtail";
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
          value="Continue — I'm wondering whether the component set is still too thin, especially for containers."
          placeholder="Continue, type a message…"
          inputLabel="Message"
          submitLabel="Send message"
        >
          <ChatComposerHint id="panel-composer-hint">
            Enter for a new line · Use Send to submit
          </ChatComposerHint>
          <ChatComposerSubmitContent>
            <Icon name="arrow-up" />
          </ChatComposerSubmitContent>
          <ChatComposerTrailing>
            <IconButton aria-label="Auto review">
              <Icon name="shield-check" />
            </IconButton>
            <Button variant="quiet" size="small">
              DeepSeek-V4.1-Flash <Badge tone="accent">1017</Badge>
            </Button>
          </ChatComposerTrailing>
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

          <IconButton aria-label="Add">
            <Icon name="plus" />
          </IconButton>
        </ComposerPanel>
      </Stack>
    </Measure>
  ),
});
