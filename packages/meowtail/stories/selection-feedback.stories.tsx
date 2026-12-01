import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  Stack,
  SegmentedControl,
  SegmentedControlLabel,
  SegmentedControlList,
  SegmentedControlItem,
  SegmentedControlItemLabel,
  TextShimmer,
  RiskConfirmation,
  RiskConfirmationAction,
  AlertDialogContent,
  AlertDialogTrigger,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogCancel,
  Checkbox,
  CheckboxInput,
  CheckboxLabel,
} from "meowtail";
import { Note } from "./specimen";

export const SegmentedFormStory = defineStory({
  id: "segmented-forms",
  title: "Segmented Control · Form ownership and reset",
  group: "Forms and selection",
  groupOrder: 40,
  component: "SegmentedControl",
  description:
    "Two controlled groups submit from inside and outside a form. The outer group can keep its current value read-only.",
  render() {
    const options = [
      { value: "a", label: "A" },
      { value: "b", label: "B" },
    ];
    const inside = signal("a");
    const outside = signal("a");
    const readOnly = signal(false);
    return (
      <Stack gap="panel" align="start">
        <form id="segmented-inside">
          <Stack gap="group" align="start">
            <SegmentedControl
              id="inside-choice"
              name="mode"
              value={inside}
              onValueChange={(value) => {
                if (value !== null) {
                  inside.value = value;
                }
              }}
            >
              <SegmentedControlLabel>{"Inner choice"}</SegmentedControlLabel>
              <SegmentedControlList>
                {options.map((option) => (
                  <SegmentedControlItem value={option.value}>
                    <SegmentedControlItemLabel>{option.label}</SegmentedControlItemLabel>
                  </SegmentedControlItem>
                ))}
              </SegmentedControlList>
            </SegmentedControl>
            <Button type="reset" variant="outline" size="small">
              Reset inner form
            </Button>
          </Stack>
        </form>
        <Stack gap="group" align="start">
          <SegmentedControl
            id="outside-choice"
            name="mode"
            form="segmented-outside"
            value={outside}
            readOnly={readOnly}
            onValueChange={(value) => {
              if (value !== null) {
                outside.value = value;
              }
            }}
          >
            <SegmentedControlLabel>{"Outer choice"}</SegmentedControlLabel>
            <SegmentedControlList>
              {options.map((option) => (
                <SegmentedControlItem value={option.value}>
                  <SegmentedControlItemLabel>{option.label}</SegmentedControlItemLabel>
                </SegmentedControlItem>
              ))}
            </SegmentedControlList>
          </SegmentedControl>
          <form id="segmented-outside">
            <Button type="reset" variant="outline" size="small">
              Reset outer form
            </Button>
          </form>
          <Button variant="quiet" size="small" onClick={() => (readOnly.value = !readOnly.value)}>
            Toggle read-only outer choice
          </Button>
        </Stack>
      </Stack>
    );
  },
});
export const SelectionFeedbackStory = defineStory({
  id: "selection-feedback",
  title: "Segmented Control · Active text and confirmation",
  group: "Forms and selection",
  groupOrder: 40,
  component: "SegmentedControl",
  description:
    "The segmented control keeps native radio semantics. Confirmation is only used for this local example and introduces no global action gate.",
  render() {
    const mode = signal("comfortable");
    const locked = signal(false);
    const active = signal(true);
    const open = signal(false);
    const acknowledged = signal(false);
    const feedback = signal("The example has not been removed.");
    return (
      <Stack align="start">
        <SegmentedControl
          id="reading-mode"
          value={mode}
          disabled={locked}
          onValueChange={(next) => {
            if (next !== null) {
              mode.value = next;
            }
          }}
        >
          <SegmentedControlLabel>{"Reading spacing"}</SegmentedControlLabel>
          <SegmentedControlList>
            <SegmentedControlItem value="comfortable">
              <SegmentedControlItemLabel>{"Comfortable"}</SegmentedControlItemLabel>
            </SegmentedControlItem>
            <SegmentedControlItem value="locked" disabled={true}>
              <SegmentedControlItemLabel>{"Automatic"}</SegmentedControlItemLabel>
            </SegmentedControlItem>
            <SegmentedControlItem value="compact">
              <SegmentedControlItemLabel>{"Compact"}</SegmentedControlItemLabel>
            </SegmentedControlItem>
          </SegmentedControlList>
        </SegmentedControl>
        <Button
          variant="quiet"
          onClick={() => {
            locked.value = !locked.value;
          }}
        >
          Toggle selection lock
        </Button>
        <TextShimmer text="Reading the file content" active={active} />
        <TextShimmer active={active} className="compound-shimmer">
          <TextShimmer text="Checking" />
          {" · "}
          <TextShimmer text="src/components" />
        </TextShimmer>
        <Button
          variant="quiet"
          onClick={() => {
            active.value = !active.value;
          }}
        >
          Toggle active state
        </Button>
        <RiskConfirmation
          id="remove-sample"
          open={open}
          acknowledged={acknowledged}
          onOpenChange={(next) => {
            if (next) acknowledged.value = false;
            open.value = next;
          }}
        >
          <AlertDialogTrigger render={(bindings) => <Button {...bindings} variant="outline" />}>
            Remove example
          </AlertDialogTrigger>
          <AlertDialogContent keepMounted>
            <AlertDialogTitle>Remove example</AlertDialogTitle>
            <AlertDialogDescription>
              This is a local component example; it does not delete real files.
            </AlertDialogDescription>
            <Checkbox
              checked={acknowledged}
              onCheckedChange={(next) => {
                acknowledged.value = next === true;
              }}
            >
              <CheckboxInput />
              <CheckboxLabel>I understand this action only affects the example.</CheckboxLabel>
            </Checkbox>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <RiskConfirmationAction
              onClick={() => {
                feedback.value = "Removed the local example.";
              }}
            >
              Confirm removal
            </RiskConfirmationAction>
          </AlertDialogContent>
        </RiskConfirmation>
        <Note role="status">{feedback}</Note>
      </Stack>
    );
  },
});
