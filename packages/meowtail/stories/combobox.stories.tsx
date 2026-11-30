import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxList,
  Field,
  FieldControl,
  FieldDescription,
  FieldLabel,
} from "meowtail";
import { Measure, Specimen, Specimens } from "./specimen";

export const ComboboxStory = defineStory({
  id: "combobox",
  title: "Combobox · Editable selection",
  group: "Forms and selection",
  groupOrder: 40,
  component: "Combobox",
  description: "Edit text, then choose a valid item before submitting.",
  render() {
    const value = signal<string | null>(null);
    const items = signal([
      { value: "", label: "Default environment" },
      { value: "dev", label: "Development" },
      { value: "prod", label: "Production" },
      { value: "locked", label: "Archived", disabled: true },
    ]);
    return (
      <Specimens>
        <Specimen label="Editable choice" note="Choose an environment before submitting.">
          <Measure width="narrow">
            <form id="combobox-form">
              <Field>
                <FieldLabel>Environment</FieldLabel>
                <FieldDescription>Select an available environment.</FieldDescription>
                <FieldControl>
                  <Combobox
                    name="environment"
                    value={value}
                    onValueChange={(next) => {
                      value.value = next;
                    }}
                    required
                    items={items}
                  >
                    <ComboboxInput id="environment-input" placeholder="Choose an environment" />
                    <ComboboxContent>
                      <ComboboxList />
                    </ComboboxContent>
                  </Combobox>
                </FieldControl>
              </Field>
              <button type="submit">Submit</button>
              <button type="reset">Reset</button>
              <button
                type="button"
                onClick={() => {
                  items.value = items.value.filter((item) => item.value !== "dev");
                }}
              >
                Remove development
              </button>
            </form>
          </Measure>
        </Specimen>
      </Specimens>
    );
  },
});
