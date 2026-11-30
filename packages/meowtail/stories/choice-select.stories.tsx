import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Select,
  SelectContent,
  SelectIndicator,
  SelectList,
  SelectTrigger,
  SelectValue,
  Field,
  FieldControl,
  FieldLabel,
} from "meowtail";
import { Specimen, Specimens } from "./specimen";

export const GroupedChoiceSelectStory = defineStory({
  id: "choice-select-grouped",
  title: "Select · Grouped options",
  group: "Forms and selection",
  groupOrder: 40,
  component: "Select",
  render() {
    const value = signal("deepseek-flash");
    return (
      <Select
        aria-label="Provider and model"
        value={value}
        onValueChange={(next) => {
          if (next !== null)
            ((next) => {
              value.value = next;
            })(next);
        }}
        items={[
          { value: "deepseek-flash", label: "DeepSeek-V41-Flash", group: "DeepSeek" },
          { value: "deepseek-pro", label: "DeepSeek-V4-Pro", group: "DeepSeek" },
          { value: "anthropic", label: "Claude", group: "Anthropic" },
        ]}
      >
        <SelectTrigger>
          <SelectValue />
          <SelectIndicator />
        </SelectTrigger>
        <SelectContent>
          <SelectList />
        </SelectContent>
      </Select>
    );
  },
});

export const ChoiceWidthStory = defineStory({
  id: "choice-select-width",
  title: "Select · Short trigger and long options",
  group: "Forms and selection",
  groupOrder: 40,
  component: "Select",
  description:
    "A matching trigger keeps its exact width; the natural popover and wide form follow their existing contracts.",
  render() {
    return (
      <Specimens>
        <Specimen
          label="Trigger width"
          note="The first list matches its trigger; the second takes its natural width."
          align="start"
        >
          <Select
            id="short-choice"
            aria-label="Short trigger choice"
            items={[
              { value: "one", label: "First option" },
              { value: "two", label: "Second option" },
            ]}
          >
            <SelectTrigger>
              <SelectValue />
              <SelectIndicator />
            </SelectTrigger>
            <SelectContent>
              <SelectList />
            </SelectContent>
          </Select>
          <Select
            id="natural-choice"
            aria-label="Natural width choice"
            items={[
              { value: "one", label: "First option" },
              { value: "two", label: "A longer second option" },
            ]}
          >
            <SelectTrigger>
              <SelectValue />
              <SelectIndicator />
            </SelectTrigger>
            <SelectContent style={{ width: "max-content" }}>
              <SelectList />
            </SelectContent>
          </Select>
        </Specimen>
        <Specimen label="Long option names" width="narrow">
          <Field>
            <FieldLabel>Full option name</FieldLabel>
            <FieldControl>
              <Select
                id="long-choice"
                defaultValue="long"
                items={[
                  {
                    value: "long",
                    label: "The project owner reviews the full change and verification record",
                  },
                  {
                    value: "path",
                    label: "workspace-very-long-source-reference-for-a-readable-selection",
                  },
                ]}
              >
                <SelectTrigger>
                  <SelectValue />
                  <SelectIndicator />
                </SelectTrigger>
                <SelectContent>
                  <SelectList />
                </SelectContent>
              </Select>
            </FieldControl>
          </Field>
        </Specimen>
      </Specimens>
    );
  },
});
