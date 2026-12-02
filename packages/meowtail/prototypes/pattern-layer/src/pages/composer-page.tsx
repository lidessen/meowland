import { h, type Child } from "meowjsx";
import {
  Badge,
  Button,
  ComposerPanel,
  Icon,
  IconButton,
  MetaRow,
  ChatComposerHint,
  ChatComposerSubmitContent,
  ChatComposerTrailing,
  ComposerPanelMeta,
} from "meowtail";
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
      <ChatComposerHint id="reference-composer-hint">
        Enter for a new line · Use Send to submit
      </ChatComposerHint>
      <ChatComposerSubmitContent>
        <Icon name="arrow-up" />
      </ChatComposerSubmitContent>
      <ChatComposerTrailing>
        <Button variant="quiet" size="small">
          DeepSeek-V4.1-Flash <Badge tone="accent">1017</Badge>
        </Button>
        <Button variant="quiet" size="small">
          Max <Icon name="chevron-down" />
        </Button>
        <IconButton aria-label="Voice input">
          <Icon name="mic" />
        </IconButton>
      </ChatComposerTrailing>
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

      <IconButton aria-label="Add attachment">
        <Icon name="plus" />
      </IconButton>
      <Button variant="quiet" size="small">
        <Icon name="shield-check" /> Auto review <Icon name="chevron-down" />
      </Button>
    </ComposerPanel>
  );
}
