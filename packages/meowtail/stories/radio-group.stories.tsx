import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  RadioGroup,
  RadioGroupLabel,
  RadioGroupItem,
  RadioGroupItemLabel,
  RadioGroupItemDescription,
} from "meowtail";

export const RadioGroupControlsStory = defineStory({
  id: "radio-group-controls",
  title: "Radio Group · Controlled and cancelable selection",
  group: "Forms and selection",
  groupOrder: 40,
  component: "RadioGroup",
  description:
    "The host controls selection and can refuse a proposed change. The radios remain native form controls.",
  render: () => {
    const selected = signal<string | null>("draft");
    const readOnly = signal(false);
    const result = signal("No change");
    return (
      <form>
        <RadioGroup
          name="delivery"
          value={selected}
          required
          readOnly={readOnly}
          onValueChange={(value, details) => {
            result.value = `${value}:${details.reason}:${details.source}`;
            if (value === "blocked") details.cancel();
            else selected.value = value;
          }}
        >
          <RadioGroupLabel>Delivery target</RadioGroupLabel>
          <RadioGroupItem value="draft">
            <RadioGroupItemLabel>Draft</RadioGroupItemLabel>
          </RadioGroupItem>
          <RadioGroupItem value="review" render={(props) => <div {...props} />}>
            <RadioGroupItemLabel>Review</RadioGroupItemLabel>
            <RadioGroupItemDescription>Send for review</RadioGroupItemDescription>
          </RadioGroupItem>
          <RadioGroupItem value="blocked">
            <RadioGroupItemLabel>Blocked</RadioGroupItemLabel>
          </RadioGroupItem>
          <RadioGroupItem value="disabled" disabled>
            <RadioGroupItemLabel>Disabled</RadioGroupItemLabel>
          </RadioGroupItem>
        </RadioGroup>
        <button type="button" onClick={() => (readOnly.value = !readOnly.value)}>
          Toggle read-only delivery
        </button>
        <button type="button" onClick={() => (selected.value = null)}>
          Clear delivery from host
        </button>
        <output data-testid="change">{result}</output>
      </form>
    );
  },
});
