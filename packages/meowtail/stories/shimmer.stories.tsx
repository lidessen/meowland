import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import { Button, Shimmer } from "meowtail";
import { Specimen, Specimens } from "./specimen";

export const ShimmerStory = defineStory({
  id: "text-shimmer",
  title: "Shimmer · Activity cue",
  component: "Shimmer",
  group: "Feedback and labels",
  groupOrder: 80,
  description: "A host-controlled sweep adds an activity cue to readable text.",
  covers: ["inactive", "controlled activity", "nested fragments"],
  render: () => {
    const active = signal(true);
    return (
      <Specimens>
        <Specimen label="Activity" align="start">
          <Shimmer text="Checking the project" active={active} />
          <Button
            variant="outline"
            onClick={() => {
              active.value = !active.value;
            }}
          >
            Toggle animation
          </Button>
        </Specimen>
        <Specimen label="Nested fragments" align="start">
          <Shimmer active>
            <Shimmer text="Reading" /> project notes
          </Shimmer>
        </Specimen>
        <Specimen label="Inactive" align="start">
          <Shimmer text="Ready to begin" />
        </Specimen>
      </Specimens>
    );
  },
});
