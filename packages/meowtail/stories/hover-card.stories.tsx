import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { Button, HoverCard, HoverCardTrigger, HoverCardContent, HoverCardCopy } from "meowtail";
import { Specimen, Specimens } from "./specimen";

export const HoverCardStatesStory = defineStory({
  id: "hover-card-states",
  title: "Hover Card · Preview states",
  component: "HoverCard",
  group: "Overlays and disclosure",
  groupOrder: 50,
  description: "Hover, focus or tap for a preview; Escape dismisses it.",
  covers: ["hover and focus", "preview and copy", "disabled"],
  render: () => (
    <Specimens>
      <Specimen label="Preview and copy" align="start">
        <HoverCard delay={200}>
          <HoverCardTrigger
            render={(bindings) => (
              <Button variant="outline" {...bindings}>
                Project notes
              </Button>
            )}
          />
          <HoverCardContent>
            <HoverCardCopy text="docs/project-notes.md">docs/project-notes.md</HoverCardCopy>
          </HoverCardContent>
        </HoverCard>
      </Specimen>
      <Specimen label="Unavailable" align="start">
        <HoverCard disabled>
          <HoverCardTrigger
            render={(bindings) => (
              <Button variant="outline" {...bindings}>
                Unavailable preview
              </Button>
            )}
          />
          <HoverCardContent>This preview is unavailable.</HoverCardContent>
        </HoverCard>
      </Specimen>
    </Specimens>
  ),
});
