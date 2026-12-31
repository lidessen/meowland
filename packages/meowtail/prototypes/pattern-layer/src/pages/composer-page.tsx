import { h, type Child } from "meowjsx";
import { Badge, Button, MetaRow } from "meowtail";
import {
  ComposerPanel,
  PromptInputHint,
  PromptInputSubmitContent,
  PromptInputTrailing,
  ComposerPanelMeta,
} from "meowtail/chat";
import { Icon } from "meowtail/icons";
import { MetaRowItem, MetaRowLabel, MetaRowIcon, MetaRowProgress } from "meowtail";

/**
 * Author scene: the page is a ComposerPanel with slots. No style/className is
 * used here; the panel, composer, rail, meta row and primitives own layout.
 */
export function ComposerPage(): Child {
  return (
    <ComposerPanel
      labels={{ input: "Message", submit: "Send message" }}
      value="Continue — I'm wondering whether the component set is still too thin, especially for containers. Here's a simple example: if we want to write one…"
      placeholder="Continue, type a message…"
    >
      <PromptInputHint id="reference-composer-hint">
        Enter for a new line · Use Send to submit
      </PromptInputHint>
      <PromptInputSubmitContent>
        <Icon name="arrow-up" />
      </PromptInputSubmitContent>
      <PromptInputTrailing>
        <Button variant="quiet" size="small">
          DeepSeek-V4.1-Flash <Badge tone="accent">1017</Badge>
        </Button>
        <Button variant="quiet" size="small">
          Max <Icon name="chevron-down" />
        </Button>
        <Button variant="quiet" size="icon" aria-label="Voice input">
          <Icon name="mic" />
        </Button>
      </PromptInputTrailing>
      <ComposerPanelMeta>
        <MetaRow align="center">
          <MetaRowItem>
            <MetaRowIcon>{<Icon name="gauge" />}</MetaRowIcon>
            <MetaRowLabel>{"7 turns 162 steps"}</MetaRowLabel>
          </MetaRowItem>
          <MetaRowItem>
            <MetaRowIcon>{<Icon name="timer" />}</MetaRowIcon>
            <MetaRowLabel>{"219 tok/s"}</MetaRowLabel>
          </MetaRowItem>
          <MetaRowItem>
            <MetaRowIcon>{<Icon name="database" />}</MetaRowIcon>
            <MetaRowLabel>{"Cache hit 99.5%"}</MetaRowLabel>
          </MetaRowItem>
          <MetaRowProgress value={45} aria-label={"Cache progress"} />
        </MetaRow>
      </ComposerPanelMeta>

      <Button variant="quiet" size="icon" aria-label="Add attachment">
        <Icon name="plus" />
      </Button>
      <Button variant="quiet" size="small">
        <Icon name="shield-check" /> Auto review <Icon name="chevron-down" />
      </Button>
    </ComposerPanel>
  );
}
