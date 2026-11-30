import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Field,
  FieldControl,
  FieldLabel,
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputIncrement,
  createNumberInputController,
  Slider,
  SliderControl,
  SliderTrack,
  SliderThumb,
  SliderValue,
  createSliderController,
  Stack,
} from "meowtail";

export const NumericControlsStory = defineStory({
  id: "numeric-controls",
  title: "Number Input · Forms and directions",
  group: "Forms and selection",
  groupOrder: 40,
  component: "NumberInput",
  description: "Edit a quantity and adjust two ranges associated with the same form.",
  render() {
    const locked = signal(false);
    const numberEvents = signal("");
    const sliderEvents = signal("");
    const sliderCommits = signal(0);
    const fieldsetResult = signal("");
    const blockedNumber = createNumberInputController();
    const blockedSlider = createSliderController();
    return (
      <Stack align="start">
        <form id="numeric-form" onSubmit={(event: Event) => event.preventDefault()}>
          <button type="reset">Reset numeric form</button>
        </form>
        <Field>
          <FieldLabel>Quantity</FieldLabel>
          <FieldControl>
            <NumberInput
              name="quantity"
              form="numeric-form"
              min={0}
              max={10}
              step={1}
              defaultValue={2}
              required
              onValueChange={(next, details) => {
                numberEvents.value = `change:${next}:${details.source}`;
              }}
              onValueCommit={(next, details) => {
                numberEvents.value = `commit:${next}:${details.source}:${details.reason}`;
              }}
            >
              <NumberInputDecrement />
              <NumberInputControl id="quantity-control" />
              <NumberInputIncrement />
            </NumberInput>
          </FieldControl>
        </Field>
        <Field>
          <FieldLabel>Fractional offset</FieldLabel>
          <FieldControl>
            <NumberInput step={1} defaultValue={0.5}>
              <NumberInputDecrement />
              <NumberInputControl id="offset-control" />
              <NumberInputIncrement />
            </NumberInput>
          </FieldControl>
        </Field>
        <Field>
          <FieldLabel>Range</FieldLabel>
          <FieldControl>
            <Slider
              name="range"
              form="numeric-form"
              defaultValue={20}
              min={0}
              max={100}
              step={5}
              readOnly={locked}
              onValueChange={(next, details) => {
                sliderEvents.value = `change:${next}:${details.source}`;
              }}
              onValueCommit={(next, details) => {
                sliderEvents.value = `commit:${next}:${details.source}`;
                sliderCommits.value++;
              }}
            >
              <SliderControl id="range-control" />
              <SliderTrack>
                <SliderThumb />
              </SliderTrack>
              <SliderValue />
            </Slider>
          </FieldControl>
        </Field>
        <Field>
          <FieldLabel>Right to left range</FieldLabel>
          <FieldControl>
            <Slider
              dir="rtl"
              name="rtl"
              form="numeric-form"
              defaultValue={20}
              min={0}
              max={100}
              step={5}
            >
              <SliderControl id="rtl-control" />
              <SliderTrack>
                <SliderThumb />
              </SliderTrack>
              <SliderValue />
            </Slider>
          </FieldControl>
        </Field>
        <button
          type="button"
          onClick={() => {
            locked.value = !locked.value;
          }}
        >
          Toggle range readonly
        </button>
        <fieldset disabled>
          <NumberInput aria-label="Disabled quantity" defaultValue={2} controller={blockedNumber}>
            <NumberInputControl />
          </NumberInput>
          <Slider aria-label="Disabled range" defaultValue={20} controller={blockedSlider}>
            <SliderControl />
            <SliderTrack>
              <SliderThumb />
            </SliderTrack>
            <SliderValue />
          </Slider>
        </fieldset>
        <button
          hidden
          id="try-disabled-numeric"
          type="button"
          onClick={() => {
            fieldsetResult.value = `${blockedNumber.setValue(3)}:${blockedSlider.setValue(30)}`;
          }}
        />
        <output hidden id="fieldset-result">
          {fieldsetResult}
        </output>
        <output hidden id="number-events">
          {numberEvents}
        </output>
        <output hidden id="slider-events">
          {sliderEvents}
        </output>
        <output hidden id="slider-commit-count">
          {sliderCommits}
        </output>
      </Stack>
    );
  },
});
