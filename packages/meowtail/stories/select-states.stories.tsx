import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldLabel,
  NativeSelect,
  NativeSelectOption,
} from "meowtail";
import { Note } from "./specimen";

export const SelectStatesStory = defineStory({
  id: "select-states",
  title: "Native Select · Groups, errors and multiple selection",
  group: "Forms and selection",
  groupOrder: 40,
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
    "read-only",
  ],
  render() {
    const feedback = signal("The current value appears here after you choose.");
    const invalid = signal(true);
    const readOnly = signal(false);
    const labels = new Map([
      ["draft", "Keep as a local draft"],
      ["review", "Send to the project owner to review the full change and verification record"],
      ["local", "Local preview only"],
      ["staging", "Staging environment"],
      ["source", "Source code changes"],
      ["tests", "Verification record"],
      ["design", "Design notes"],
    ]);
    const changed = (next: string | null | readonly string[]) => {
      const values = typeof next === "string" ? [next] : (next ?? []);
      feedback.value = `Selected: ${
        values
          .map((value) => labels.get(value))
          .filter(Boolean)
          .join(", ") || "None"
      }`;
    };
    return (
      <div className="workshop-stack workshop-constrained">
        <header className="workshop-composition-header">
          <h2>Organize the delivery</h2>
          <p>First choose the delivery target, then select the outcomes to include.</p>
        </header>
        <Field>
          <FieldLabel>Delivery target</FieldLabel>
          <FieldDescription>Use the arrow keys to choose and Enter to confirm.</FieldDescription>
          <FieldControl>
            <NativeSelect
              id="select-grouped"
              defaultValue="review"
              readOnly={readOnly}
              onValueChange={changed}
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
          <FieldControl>
            <NativeSelect
              id="select-invalid"
              required
              onValueChange={(next) => {
                changed(next);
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
              readOnly={readOnly}
              onValueChange={changed}
            >
              <NativeSelectOption value="source">Source code changes</NativeSelectOption>
              <NativeSelectOption value="tests">Verification record</NativeSelectOption>
              <NativeSelectOption value="design">Design notes</NativeSelectOption>
            </NativeSelect>
          </FieldControl>
        </Field>
        <Button type="button" variant="quiet" onClick={() => (readOnly.value = !readOnly.value)}>
          Toggle read-only choices
        </Button>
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
        <Note role="status">{feedback}</Note>
      </div>
    );
  },
});
