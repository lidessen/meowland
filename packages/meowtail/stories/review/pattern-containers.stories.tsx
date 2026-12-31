import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  ActionRail,
  ActionRailLeading,
  ActionRailSubmit,
  ActionRailTrailing,
  Button,
  MetaRow,
  Stack,
} from "meowtail";
import { Icon } from "meowtail/icons";
import { MetaRowItem, MetaRowLabel, MetaRowIcon, MetaRowProgress } from "meowtail";
import { Measure } from "../specimen";

export const PatternContainersStory = defineStory({
  id: "pattern-containers",
  title: "Composition Containers · Action rail and meta row",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Actions and facts",
  description:
    "The action rail owns start/end anchoring and keeps the submit action visible; the meta row owns fact separators, wrapping and progress. Callers pass actions and facts, not layout styles.",
  covers: [
    "ActionRail leading/trailing/submit",
    "ActionRail trailing label",
    "MetaRow items and separators",
    "MetaRow progress",
    "MetaRow centered facts",
  ],
  render: () => (
    <Measure width="content">
      <Stack gap="panel">
        <Stack gap="group">
          <strong>Action rail</strong>
          <span>
            Leading actions stay at the start; trailing actions and the submit action stay at the
            end. Flexible actions wrap so the submit action remains visible.
          </span>
        </Stack>
        <ActionRail aria-label="Composer actions" role="group">
          <ActionRailLeading>
            <Button variant="quiet" size="small">
              Add
            </Button>
          </ActionRailLeading>
          <ActionRailTrailing>
            <Button variant="quiet" size="small">
              Auto review
            </Button>
            <Button variant="quiet" size="icon" aria-label="Voice input">
              <Icon name="message-square" />
            </Button>
          </ActionRailTrailing>
          <ActionRailSubmit>
            <Button size="small" aria-label="Send message">
              <Icon name="arrow-up" />
            </Button>
          </ActionRailSubmit>
        </ActionRail>
        <ActionRail aria-label="Long action rail" role="group">
          <ActionRailLeading>
            <Button variant="quiet" size="icon" aria-label="Add an attachment">
              <Icon name="plus" />
            </Button>
          </ActionRailLeading>
          <ActionRailTrailing>
            <Button variant="quiet" size="small">
              A long provider or model selection to inspect
            </Button>
            <Button variant="quiet" size="icon" aria-label="Voice input">
              <Icon name="message-square" />
            </Button>
          </ActionRailTrailing>
          <ActionRailSubmit>
            <Button size="small" aria-label="Send message">
              <Icon name="arrow-up" />
            </Button>
          </ActionRailSubmit>
        </ActionRail>

        <Stack gap="group">
          <strong>Meta row</strong>
          <span>
            Facts keep separators and wrap instead of clipping. Progress is one more fact and does
            not add a leading separator when the row has no items.
          </span>
        </Stack>
        <MetaRow aria-label="Run facts">
          <MetaRowItem>
            <MetaRowIcon>{<Icon name="refresh-cw" />}</MetaRowIcon>
            <MetaRowLabel>{"7 turns 162 steps"}</MetaRowLabel>
          </MetaRowItem>
          <MetaRowItem>
            <MetaRowLabel>{"219 tok/s"}</MetaRowLabel>
          </MetaRowItem>
          <MetaRowItem>
            <MetaRowIcon>{<Icon name="list-checks" />}</MetaRowIcon>
            <MetaRowLabel>{"Cache hit 99.5%"}</MetaRowLabel>
          </MetaRowItem>
          <MetaRowProgress value={45} aria-label={"Cache progress"} />
        </MetaRow>
        <MetaRow aria-label="Centered run facts" align="center">
          <MetaRowItem>
            <MetaRowIcon>{<Icon name="folder" />}</MetaRowIcon>
            <MetaRowLabel>{"46.9M tokens"}</MetaRowLabel>
          </MetaRowItem>
          <MetaRowItem>
            <MetaRowLabel>{"Session budget"}</MetaRowLabel>
          </MetaRowItem>
          <MetaRowProgress value={72} aria-label={"Session budget"} tone={"accent"} />
        </MetaRow>
        <MetaRow aria-label="Progress only">
          <MetaRowProgress value={72} aria-label={"Session budget"} />
        </MetaRow>
      </Stack>
    </Measure>
  ),
});
