import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  ActionRow,
  Button,
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxList,
  ComboboxTrigger,
  Field,
  FieldControl,
  FieldDescription,
  FieldLabel,
  Stack,
} from "meowtail";
import { Icon } from "meowtail/icons";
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
              <Stack gap="section">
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
                      <ComboboxTrigger aria-label="Show environment options">
                        <Icon name="chevron-down" />
                      </ComboboxTrigger>
                      <ComboboxContent>
                        <ComboboxList />
                      </ComboboxContent>
                    </Combobox>
                  </FieldControl>
                </Field>
                <ActionRow>
                  <Button
                    type="button"
                    variant="quiet"
                    onClick={() => {
                      items.value = items.value.filter((item) => item.value !== "dev");
                    }}
                  >
                    Remove development
                  </Button>
                  <Button type="reset" variant="outline">
                    Reset
                  </Button>
                  <Button type="submit">Submit</Button>
                </ActionRow>
              </Stack>
            </form>
          </Measure>
        </Specimen>
      </Specimens>
    );
  },
});
