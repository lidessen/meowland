import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  Checkbox,
  CheckboxInput,
  CheckboxLabel,
  RadioGroup,
  RadioGroupLabel,
  RadioGroupItem,
  RadioGroupItemLabel,
  RadioGroupItemDescription,
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldLabel,
  Inline,
  NativeSelect,
  NativeSelectOption,
  Stack,
} from "meowtail";

export const SelectStatesStory = defineStory({
  id: "select-states",
  title: "Native Select · Groups, errors and multiple selection",
  group: "Form inputs",
  groupOrder: 20,
  component: "NativeSelect",
  variant: "Groups and multiple selection",
  description:
    "Keeps native options and keyboard behavior. size is the number of visible rows; multiple selection uses the platform modifier keys.",
  covers: [
    "NativeSelect required/invalid/disabled",
    "optgroup/disabled option",
    "multiple/size",
    "long option",
    "keyboard native",
  ],
  render() {
    const feedback = signal("The current value appears here after you choose.");
    const invalid = signal(true);
    const labels = new Map([
      ["draft", "Keep as a local draft"],
      ["review", "Send to the project owner to review the full change and verification record"],
      ["local", "Local preview only"],
      ["staging", "Staging environment"],
      ["source", "Source code changes"],
      ["tests", "Verification record"],
      ["design", "Design notes"],
    ]);
    const changed = (label: string, next: string | null | readonly string[]) => {
      const values = typeof next === "string" ? [next] : (next ?? []);
      feedback.value = `${label} selected: ${
        values
          .map((value) => labels.get(value))
          .filter(Boolean)
          .join(", ") || "None"
      }. Only the local example updates.`;
    };
    return (
      <div className="workshop-stack workshop-constrained">
        <header className="workshop-composition-header">
          <h2>Native select capability comparison</h2>
          <p>
            Groups, required errors, multiple selection, and disabled states are separate examples;
            choosing only updates the local receipt and does not publish the delivery.
          </p>
        </header>
        <Field>
          <FieldLabel>Delivery target</FieldLabel>
          <FieldDescription>
            Grouped single selection; use the arrow keys to choose and Enter to confirm.
          </FieldDescription>
          <FieldControl>
            <NativeSelect
              id="select-grouped"
              defaultValue="review"
              onValueChange={(next) => changed("Delivery target", next)}
            >
              <optgroup label="Current project">
                <NativeSelectOption value="draft">Keep as a local draft</NativeSelectOption>
                <NativeSelectOption value="review">
                  Send to the project owner to review the full change and verification record
                </NativeSelectOption>
              </optgroup>
              <optgroup label="External targets">
                <NativeSelectOption disabled value="no-remote-connected-yet">
                  No remote connected yet
                </NativeSelectOption>
              </optgroup>
            </NativeSelect>
          </FieldControl>
        </Field>
        <Field invalid={invalid}>
          <FieldLabel>Release environment</FieldLabel>
          <FieldDescription id="select-invalid-description">
            Required validation example; choosing a value clears the error.
          </FieldDescription>
          <FieldControl>
            <NativeSelect
              id="select-invalid"
              required
              onValueChange={(next) => {
                changed("Release environment", next);
                invalid.value = !next;
              }}
            >
              <NativeSelectOption value="">Select an environment</NativeSelectOption>
              <NativeSelectOption value="local">Local preview only</NativeSelectOption>
              <NativeSelectOption value="staging">Staging environment</NativeSelectOption>
            </NativeSelect>
          </FieldControl>
          <FieldError id="select-invalid-error" hidden={derived(() => !invalid.value)}>
            Select an environment to continue.
          </FieldError>
        </Field>
        <Field>
          <FieldLabel>Included outcomes</FieldLabel>
          <FieldDescription>
            Hold ⌘ / Ctrl to add selections; use Shift for a range.
          </FieldDescription>
          <FieldControl>
            <NativeSelect
              id="select-multiple"
              multiple
              size={3}
              defaultValue={["source"]}
              onValueChange={(next) => changed("Included outcomes", next)}
            >
              <NativeSelectOption value="source">Source code changes</NativeSelectOption>
              <NativeSelectOption value="tests">Verification record</NativeSelectOption>
              <NativeSelectOption value="design">Design notes</NativeSelectOption>
            </NativeSelect>
          </FieldControl>
        </Field>
        <Field>
          <FieldLabel>Locked target</FieldLabel>
          <FieldControl>
            <NativeSelect id="select-disabled" disabled>
              <NativeSelectOption value="this-task-uses-the-local-workspace">
                This task uses the local workspace
              </NativeSelectOption>
            </NativeSelect>
          </FieldControl>
        </Field>
        <p role="status" className="workshop-feedback">
          {feedback}
        </p>
      </div>
    );
  },
});

export const DeliveryChoiceStory = defineStory({
  id: "delivery-choice",
  title: "Selection use cases · Prepare a local delivery list",
  group: "Form inputs",
  groupOrder: 20,
  component: "RadioGroup",
  variant: "On-screen comparison and multiple selection",
  description:
    "Compare a few targets on one screen and add outcomes independently; submitting only generates a list on this page and does not send or publish.",
  render() {
    const feedback = signal("No list generated yet; the choices below are a draft.");
    return (
      <form
        className="workshop-constrained"
        onSubmit={(event: Event) => {
          event.preventDefault();
          const form = event.currentTarget as HTMLFormElement;
          const data = new FormData(form);
          const destination =
            data.get("destination") === "review"
              ? "Send to the project owner to review the full change and verification record"
              : "Keep as a local draft";
          const contents = data.getAll("contents").join(", ") || "No outcomes included";
          feedback.value = `Local list generated: ${destination}; ${contents}. After changing your choices, generate it again.`;
        }}
      >
        <Stack gap="panel">
          <Stack gap="group">
            <strong>Prepare a local delivery list</strong>
            <span style={{ textWrap: "balance" }}>
              First choose the delivery target, then select the outcomes to include. The list
              appears only on this page.
            </span>
          </Stack>
          <RadioGroup name="destination" defaultValue="review">
            <RadioGroupLabel>Delivery target</RadioGroupLabel>
            {[
              {
                value: "draft",
                label: "Keep as a local draft",
                description: "Keep it in the workspace and continue preparing later.",
              },
              {
                value: "review",
                label:
                  "Send to the project owner to review the full change and verification record",
                description: "Put the change and checking materials in one list.",
              },
              { value: "remote", label: "No remote connected yet", disabled: true },
            ].map((option) => (
              <RadioGroupItem
                value={option.value}
                disabled={"disabled" in option && option.disabled === true}
              >
                <RadioGroupItemLabel>{option.label}</RadioGroupItemLabel>
                {"description" in option && typeof option.description === "string" ? (
                  <RadioGroupItemDescription>{option.description}</RadioGroupItemDescription>
                ) : null}
              </RadioGroupItem>
            ))}
          </RadioGroup>
          <fieldset style={{ border: "0", padding: "0", margin: "0" }}>
            <legend>Included outcomes</legend>
            <Stack gap="group">
              <Checkbox name="contents" value="Source code changes" defaultChecked>
                <CheckboxInput />
                <CheckboxLabel>Source code changes</CheckboxLabel>
              </Checkbox>
              <Checkbox name="contents" value="Verification record">
                <CheckboxInput />
                <CheckboxLabel>Verification record</CheckboxLabel>
              </Checkbox>
              <Checkbox name="contents" value="Design notes">
                <CheckboxInput />
                <CheckboxLabel>Design notes</CheckboxLabel>
              </Checkbox>
            </Stack>
          </fieldset>
          <Inline>
            <Button type="submit">Generate local list</Button>
          </Inline>
          <p role="status" className="workshop-feedback">
            {feedback}
          </p>
        </Stack>
      </form>
    );
  },
});
