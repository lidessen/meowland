import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogCancel,
  AlertDialogAction,
  RiskConfirmation,
  RiskConfirmationAction,
  createAlertDialogController,
  createRiskConfirmationController,
} from "meowtail";

export const AlertResultSignal = defineStory({
  id: "alert-result-signal",
  title: "Alert result signals",
  group: "Tests",
  render: () => {
    const value = signal("initial");
    const result = signal("");
    const alert = createAlertDialogController();
    const risk = createRiskConfirmationController();
    return (
      <div>
        <button
          onClick={() => {
            value.value = "at-open";
            result.value = "";
            void alert.open().then((answer) => {
              result.value = String(answer.returnValue);
            });
          }}
        >
          Open alert
        </button>
        <button
          onClick={() => {
            value.value = "at-open";
            result.value = "";
            void risk.open().then((answer) => {
              result.value = String(answer.returnValue);
            });
          }}
        >
          Open risk
        </button>
        <output aria-label="Result">{result}</output>
        <AlertDialog controller={alert}>
          <AlertDialogContent keepMounted>
            <AlertDialogTitle>Alert</AlertDialogTitle>
            <button
              onClick={() => {
                value.value = "updated";
              }}
            >
              Update result
            </button>
            <AlertDialogCancel
              value={value}
              onClick={() => {
                value.value = "after-click";
              }}
            >
              Cancel result
            </AlertDialogCancel>
            <AlertDialogAction
              value={value}
              onAction={() => {
                value.value = "after-click";
                return new Promise<void>((resolve) => setTimeout(resolve, 20));
              }}
            >
              Confirm result
            </AlertDialogAction>
          </AlertDialogContent>
        </AlertDialog>
        <RiskConfirmation acknowledged={true} controller={risk}>
          <AlertDialogContent keepMounted>
            <AlertDialogTitle>Risk</AlertDialogTitle>
            <button
              onClick={() => {
                value.value = "updated";
              }}
            >
              Update result
            </button>
            <RiskConfirmationAction
              value={value}
              onAction={() => {
                value.value = "after-click";
                return new Promise<void>((resolve) => setTimeout(resolve, 20));
              }}
            >
              Confirm risk
            </RiskConfirmationAction>
          </AlertDialogContent>
        </RiskConfirmation>
      </div>
    );
  },
});
