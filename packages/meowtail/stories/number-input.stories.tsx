import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldLabel,
  NumberInput,
  NumberInputDecrement,
  NumberInputControl,
  NumberInputIncrement,
  Stack,
} from "meowtail";

export const NumberInputStory = defineStory({
  id: "number-input",
  title: "Number Input · Type or step",
  group: "Forms and selection",
  groupOrder: 40,
  component: "NumberInput",
  description: "Type a number or use the stepper. Values clamp to min, max and step on commit.",
  covers: ["NumberInput stepper", "min/max/step", "disabled"],
  render: () => {
    const quantity = signal<number | null>(2);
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
            >
              <NumberInputDecrement />
              <NumberInputControl />
              <NumberInputIncrement />
            </NumberInput>
          </FieldControl>
        </Field>
        <Field>
          <FieldLabel>Line height</FieldLabel>
          <FieldControl>
            <NumberInput id="story-leading" defaultValue={1.5} min={1} max={2} step={0.1}>
              <NumberInputDecrement />
              <NumberInputControl />
              <NumberInputIncrement />
            </NumberInput>
          </FieldControl>
        </Field>
        <Field>
          <FieldLabel>Unavailable</FieldLabel>
          <FieldControl>
            <NumberInput id="story-locked" defaultValue={3} disabled>
              <NumberInputDecrement />
              <NumberInputControl />
              <NumberInputIncrement />
            </NumberInput>
          </FieldControl>
        </Field>
      </Stack>
    );
  },
});
