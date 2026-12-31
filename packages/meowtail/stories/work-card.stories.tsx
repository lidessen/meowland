import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import { Icon } from "meowtail/icons";
import {
  WorkCard,
  WorkCardIcon,
  WorkCardCopy,
  WorkCardTitle,
  WorkCardStatus,
  WorkCardStatusLabel,
  WorkCardDetail,
  WorkCardAction,
} from "meowtail";
import { SchemePair } from "./scheme-pair";

export const WorkCardStory = defineStory({
  id: "work-card",
  title: "Work Card · Task entry in a conversation",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "WorkCard",
  variant: "States and detail entry",
  description:
    "A work card is the entry point for one piece of work in a conversation: the title keeps the wording from when it was published, the status line explains current progress, and the whole card opens details. Only a completed goal uses a solid dot; a returned run stays hollow.",
  covers: [
    "WorkCard processing/returned/success/warning/unknown",
    "long title",
    "detail fact",
    "keyboard activation",
    "light and dark",
  ],
  render() {
    const opened = signal("Not opened yet");
    const open = (name: string) => () => {
      opened.value = `Opened: ${name}`;
    };
    return (
      <SchemePair width={480}>
        {() => (
          <div style={{ display: "grid", gap: "12px" }}>
            <WorkCard status="running" onClick={open("prototype notes")}>
              <WorkCardIcon></WorkCardIcon>
              <WorkCardCopy>
                <WorkCardTitle>Organize notes from the workflow prototype trial</WorkCardTitle>
                <WorkCardStatus>
                  <WorkCardStatusLabel>
                    In progress: reviewing the record format
                  </WorkCardStatusLabel>
                  <WorkCardDetail>1 outcome linked</WorkCardDetail>
                </WorkCardStatus>
              </WorkCardCopy>
              <WorkCardAction></WorkCardAction>
            </WorkCard>
            <WorkCard status="returned" onClick={open("release notes")}>
              <WorkCardIcon></WorkCardIcon>
              <WorkCardCopy>
                <WorkCardTitle>Complete the release notes</WorkCardTitle>
                <WorkCardStatus>
                  <WorkCardStatusLabel>
                    Backend returned · awaiting a public reply
                  </WorkCardStatusLabel>
                </WorkCardStatus>
              </WorkCardCopy>
              <WorkCardAction></WorkCardAction>
            </WorkCard>
            <WorkCard status="waiting" onClick={open("Kimi")}>
              <WorkCardIcon>
                <Icon name="list-checks" />
              </WorkCardIcon>
              <WorkCardCopy>
                <WorkCardTitle>Verify the Kimi provider trial results</WorkCardTitle>
                <WorkCardStatus>
                  <WorkCardStatusLabel>Waiting for your answer</WorkCardStatusLabel>
                </WorkCardStatus>
              </WorkCardCopy>
              <WorkCardAction></WorkCardAction>
            </WorkCard>
            <WorkCard status="success" onClick={open("migration")}>
              <WorkCardIcon></WorkCardIcon>
              <WorkCardCopy>
                <WorkCardTitle>
                  Migrate the old Notes data while keeping all history and attachments, and remove
                  the interfaces and configuration items that have already been replaced
                </WorkCardTitle>
                <WorkCardStatus>
                  <WorkCardStatusLabel>Goal completed</WorkCardStatusLabel>
                </WorkCardStatus>
              </WorkCardCopy>
              <WorkCardAction></WorkCardAction>
            </WorkCard>
            <WorkCard status="unknown" onClick={open("registration")}>
              <WorkCardIcon></WorkCardIcon>
              <WorkCardCopy>
                <WorkCardTitle>A goal that has not started</WorkCardTitle>
                <WorkCardStatus>
                  <WorkCardStatusLabel>Goal registered</WorkCardStatusLabel>
                </WorkCardStatus>
              </WorkCardCopy>
              <WorkCardAction>View work</WorkCardAction>
            </WorkCard>
            <p style={{ margin: 0, fontSize: "12.5px", color: "var(--ui-ink-tertiary)" }}>
              {opened}
            </p>
          </div>
        )}
      </SchemePair>
    );
  },
});
