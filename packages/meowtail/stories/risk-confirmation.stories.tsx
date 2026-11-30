import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  Checkbox,
  CheckboxInput,
  CheckboxLabel,
  RiskConfirmation,
  RiskConfirmationAction,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogCancel,
} from "meowtail";
import { Note, Specimen, Specimens } from "./specimen";

export const RiskConfirmationStory = defineStory({
  id: "risk-confirmation",
  title: "Risk Confirmation · Acknowledging an action",
  component: "RiskConfirmation",
  group: "Overlays and disclosure",
  groupOrder: 50,
  description:
    "The host opens the dialog and receives a decision after the reader acknowledges the stated consequence.",
  covers: ["RiskConfirmation", "acknowledgement", "cancel", "confirm"],
  render: () => {
    const open = signal(false);
    const acknowledged = signal(false);
    const feedback = signal("No decision made.");
    return (
      <Specimens>
        <Specimen label="Local example" align="start">
          <Button
            onClick={() => {
              acknowledged.value = false;
              open.value = true;
            }}
          >
            Remove example
          </Button>
          <RiskConfirmation
            id="story-risk-confirmation"
            open={open}
            acknowledged={acknowledged}
            onOpenChange={(next, details) => {
              open.value = next;
              if (!next && details.reason === "escape-key") feedback.value = "Removal cancelled.";
            }}
          >
            <AlertDialogContent keepMounted>
              <AlertDialogTitle>Remove example</AlertDialogTitle>
              <AlertDialogDescription>
                This action removes the local example from this demonstration.
              </AlertDialogDescription>
              <Checkbox
                checked={acknowledged}
                onCheckedChange={(next) => {
                  acknowledged.value = next === true;
                }}
              >
                <CheckboxInput />
                <CheckboxLabel>I understand the example will be removed.</CheckboxLabel>
              </Checkbox>
              <AlertDialogCancel
                onClick={() => {
                  feedback.value = "Removal cancelled.";
                }}
              >
                Cancel
              </AlertDialogCancel>
              <RiskConfirmationAction
                onClick={() => {
                  feedback.value = "Local example removed.";
                }}
              >
                Remove example
              </RiskConfirmationAction>
            </AlertDialogContent>
          </RiskConfirmation>
          <Note role="status">{feedback}</Note>
        </Specimen>
      </Specimens>
    );
  },
});
