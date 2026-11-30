import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import { Field, FieldControl, FieldDescription, FieldLabel, NumberInput, Stack } from "meowtail";

export const NumberInputStory = defineStory({
  id: "number-input",
  title: "Number Input · Type or step",
  group: "Forms and selection",
  groupOrder: 40,
  component: "NumberInput",
  description:
    "Type a number or use the stepper. Values clamp to min, max and step on commit, and the committed figure uses the decimal places of the step.",
  covers: ["NumberInput stepper", "min/max/step", "formatting", "disabled"],
  render: () => {
    const quantity = signal<number | undefined>(2);
    return (
      <Stack align="start">
        <Field>
          <FieldLabel>Copies</FieldLabel>
          <FieldDescription>1 to 12, in whole numbers.</FieldDescription>
          <FieldControl>
            <NumberInput
              id="story-copies"
              min={1}
              max={12}
              step={1}
              value={quantity}
              onValueChange={(next) => {
                quantity.value = next;
              }}
            />
          </FieldControl>
        </Field>
        <Field>
          <FieldLabel>Line height</FieldLabel>
          <FieldControl>
            <NumberInput id="story-leading" defaultValue={1.5} min={1} max={2} step={0.1} />
          </FieldControl>
        </Field>
        <Field>
          <FieldLabel>Unavailable</FieldLabel>
          <FieldControl>
            <NumberInput id="story-locked" defaultValue={3} disabled />
          </FieldControl>
        </Field>
      </Stack>
    );
  },
});
