import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  Field,
  FieldControl,
  FieldDescription,
  FieldLabel,
  Input,
  PathPicker,
  Stack,
} from "meowtail";

export const PathPickerStory = defineStory({
  id: "path-picker",
  title: "Path Picker · Manual entry and host browsing",
  group: "Forms and selection",
  groupOrder: 40,
  component: "PathPicker",
  covers: ["PathPicker", "Field", "Input", "Button", "cancel", "failure", "disabled", "readonly"],
  render: () => {
    const value = signal("/Users/demo/Projects/my-project");
    let result: "selected" | "cancelled" | "failed" = "selected";
    return (
      <Stack gap="section" className="workshop-constrained">
        <Field>
          <FieldLabel>Project name</FieldLabel>
          <FieldControl>
            <Input id="picker-name" defaultValue="Personal website" />
          </FieldControl>
        </Field>
        <Field>
          <FieldLabel>Local directory</FieldLabel>
          <FieldDescription>
            The demo picker only returns a fixed path; it does not read files or grant access.
          </FieldDescription>
          <FieldControl>
            <PathPicker
              id="picker-directory"
              aria-label="Local directory"
              value={value}
              kind="directory"
              onValueChange={(next) => {
                value.value = next;
              }}
              onChoose={async () => {
                await new Promise((resolve) => setTimeout(resolve, 450));
                if (result === "failed") throw new Error("Picker unavailable");
                return result === "cancelled" ? null : "/Users/demo/Projects/selected-project";
              }}
            />
          </FieldControl>
        </Field>
        <Stack gap="group" align="start">
          <Button
            variant="quiet"
            onClick={() => {
              result = "selected";
            }}
          >
            Simulate a successful choice
          </Button>
          <Button
            variant="quiet"
            onClick={() => {
              result = "cancelled";
            }}
          >
            Simulate a canceled choice
          </Button>
          <Button
            variant="quiet"
            onClick={() => {
              result = "failed";
            }}
          >
            Simulate a failed choice
          </Button>
        </Stack>
        <Field>
          <FieldLabel>File path</FieldLabel>
          <FieldControl>
            <PathPicker
              id="picker-file"
              aria-label="File path"
              value="/tmp/report.md"
              onValueChange={() => {}}
              onChoose={async () => null}
              readOnly
            />
          </FieldControl>
        </Field>
        <Field>
          <FieldLabel>Waiting to save</FieldLabel>
          <FieldControl>
            <PathPicker
              id="picker-disabled"
              aria-label="Waiting to save"
              value="/tmp/project"
              kind="directory"
              onValueChange={() => {}}
              onChoose={async () => null}
              disabled
            />
          </FieldControl>
        </Field>
        <Field>
          <FieldLabel>Enter a directory manually</FieldLabel>
          <FieldDescription>
            When the host offers no picker, keep entering an absolute path manually.
          </FieldDescription>
          <FieldControl>
            <PathPicker
              id="picker-manual"
              aria-label="Enter a directory manually"
              value={value}
              onValueChange={(next) => {
                value.value = next;
              }}
            />
          </FieldControl>
        </Field>
      </Stack>
    );
  },
});
