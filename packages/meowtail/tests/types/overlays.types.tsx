import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogCancel,
  AlertDialogAction,
  RiskConfirmation,
  RiskConfirmationAction,
  Toast,
  ToastTitle,
  ToastAction,
  ToastRegion,
  OverlayHost,
  createOverlayHost,
  createAlertDialogController,
} from "../../src";

const host = createOverlayHost({ side: "top", align: "end", maxVisible: 2 });
const decision: Promise<{ action: "confirm" | "cancel" | "abort" | "unmount" }> = host.confirm({
  title: "Remove?",
  description: "This cannot be undone.",
  signal: new AbortController().signal,
});
const toast = host.toast({
  title: "Saved",
  priority: "normal",
  duration: 1000,
  action: { label: "Undo", onAction: async () => {} },
});
toast.close();
const checked = signal(false);
const resultValue = signal("confirm");
const view = (
  <div>
    <OverlayHost host={host} />
    <AlertDialog controller={createAlertDialogController()}>
      <AlertDialogContent>
        <AlertDialogTitle>Review</AlertDialogTitle>
        <AlertDialogDescription>Check the details.</AlertDialogDescription>
        <AlertDialogCancel value={resultValue}>Cancel</AlertDialogCancel>
        <AlertDialogAction value={resultValue}>Confirm</AlertDialogAction>
      </AlertDialogContent>
    </AlertDialog>
    <RiskConfirmation acknowledged={checked}>
      <AlertDialogContent>
        <AlertDialogTitle>Danger</AlertDialogTitle>
        <AlertDialogDescription>Review risk.</AlertDialogDescription>
        <RiskConfirmationAction value={resultValue}>Continue</RiskConfirmationAction>
      </AlertDialogContent>
    </RiskConfirmation>
    <ToastRegion>
      <Toast>
        <ToastTitle>Saved</ToastTitle>
        <ToastAction onAction={async () => {}}>Undo</ToastAction>
      </Toast>
    </ToastRegion>
  </div>
);
void decision;
void view;
// @ts-expect-error alert dialogs are modal by definition.
const invalidModal = <AlertDialog modal={false} />;
// @ts-expect-error a toast uses content parts rather than a message prop.
const invalidToast = <Toast message="Saved" />;
// @ts-expect-error risk confirmation uses composition instead of legacy label props.
const invalidRisk = <RiskConfirmation acknowledged={false} title="Warning" />;
void invalidModal;
void invalidToast;
void invalidRisk;
