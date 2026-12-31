import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { mapSignal, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  OverlayHost,
  Stack,
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverClose,
  PopoverTitle,
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogCancel,
  AlertDialogAction,
  createOverlayHost,
} from "meowtail";
import { createMeowtail } from "meowtail/registry";

export const OverlayHostStory = defineStory({
  id: "overlay-host",
  title: "Toast Region · Confirmations and notifications",
  group: "Feedback and labels",
  groupOrder: 80,
  component: "ToastRegion",
  covers: ["OverlayHost", "AlertDialog", "ToastRegion", "queue"],
  render() {
    const host = createOverlayHost({ maxVisible: 1 });
    const otherHost = createOverlayHost();
    const insideHost = createOverlayHost();
    const mounted = signal(true);
    const result = signal("No decisions");
    const attempts = signal(0);
    const alertAttempts = signal(0);
    const alertOpen = signal(false);
    let dialog: HTMLDialogElement | undefined;
    return (
      <Stack gap="group" align="start">
        <Button
          onClick={() => {
            const first = host.confirm({
              title: "First decision",
              description: "Review the first action.",
            });
            const second = host.confirm({
              title: "Second decision",
              description: "Review the next action.",
            });
            void Promise.all([first, second]).then((values) => {
              result.value = values.map((v) => v.action).join(",");
            });
          }}
        >
          Queue confirmations
        </Button>
        <Button
          onClick={() => {
            const abort = new AbortController();
            const first = host.confirm({
              title: "Keep first",
              description: "Wait for the next request.",
            });
            const second = host.confirm({
              title: "Abort second",
              description: "This stays queued.",
              signal: abort.signal,
            });
            abort.abort();
            void Promise.all([first, second]).then((values) => {
              result.value = values.map((v) => v.action).join(",");
            });
          }}
        >
          Queue and abort
        </Button>
        <Button
          onClick={() => {
            const first = host.confirm({
              title: "Unmount first",
              description: "The host will be removed.",
            });
            const second = host.confirm({
              title: "Unmount second",
              description: "The host will be removed.",
            });
            void Promise.all([first, second]).then((values) => {
              result.value = values.map((v) => v.action).join(",");
            });
            setTimeout(() => {
              mounted.value = false;
            }, 100);
          }}
        >
          Queue and unmount
        </Button>
        <Button
          onClick={() => {
            const abort = new AbortController();
            void host
              .confirm({
                title: "Active abort",
                description: "This request will be aborted.",
                signal: abort.signal,
              })
              .then((value) => {
                result.value = value.action;
              });
            setTimeout(() => abort.abort(), 100);
          }}
        >
          Abort active confirmation
        </Button>
        <Button
          onClick={() => {
            host.toast({ title: "First toast", duration: 600 });
            host.toast({ title: "Second toast", duration: 600 });
          }}
        >
          Queue toasts
        </Button>
        <Button onClick={() => dialog?.showModal()}>Open native blocker</Button>
        <Popover id="manual-modal" modal>
          <PopoverTrigger>Open manual modal</PopoverTrigger>
          <PopoverContent keepMounted>
            <PopoverTitle>Manual modal</PopoverTitle>
            <Button onClick={() => host.toast({ title: "Manual modal toast", duration: 600 })}>
              Toast during manual modal
            </Button>
            <PopoverClose>Close manual modal</PopoverClose>
          </PopoverContent>
        </Popover>
        <Button
          onClick={() => {
            host.toast({ title: "First runtime toast" });
          }}
        >
          Toast first runtime
        </Button>
        <Button
          onClick={() => {
            otherHost.toast({ title: "Second runtime toast" });
          }}
        >
          Toast second runtime
        </Button>
        <Button
          onClick={() => {
            host.toast({
              title: "Retry notification",
              action: {
                label: "Retry",
                onAction: () => {
                  attempts.value++;
                  return new Promise<void>((_resolve, reject) =>
                    setTimeout(() => reject(new Error("Failed")), 100),
                  );
                },
              },
            });
          }}
        >
          Show retry toast
        </Button>
        <Button
          onClick={() => {
            alertOpen.value = true;
          }}
        >
          Open async alert
        </Button>
        <AlertDialog
          open={alertOpen}
          onOpenChange={(next) => {
            alertOpen.value = next;
          }}
        >
          <AlertDialogContent keepMounted>
            <AlertDialogTitle>Async review</AlertDialogTitle>
            <AlertDialogDescription>Retry the local action.</AlertDialogDescription>
            <AlertDialogCancel>Cancel async</AlertDialogCancel>
            <AlertDialogAction
              onAction={() => {
                alertAttempts.value++;
                return new Promise<void>((_resolve, reject) =>
                  setTimeout(() => reject(new Error("Failed")), 100),
                );
              }}
            >
              Run async
            </AlertDialogAction>
            <AlertDialogAction
              onAction={() => new Promise<void>((resolve) => setTimeout(resolve, 500))}
            >
              Complete async
            </AlertDialogAction>
          </AlertDialogContent>
        </AlertDialog>
        <output aria-label="Alert attempts">{alertAttempts}</output>
        <output aria-label="Retry attempts">{attempts}</output>
        <output aria-label="Host results">{result}</output>
        <dialog
          aria-label="Native blocker"
          ref={(node: HTMLDialogElement) => {
            dialog = node;
          }}
        >
          <button onClick={() => host.toast({ title: "Deferred toast", duration: 600 })}>
            Toast during modal
          </button>
          <button onClick={() => insideHost.toast({ title: "Inside toast" })}>
            Toast inside modal
          </button>
          <button
            onClick={() => {
              void host
                .confirm({
                  title: "Nested confirmation",
                  description: "Confirm while a dialog is open.",
                })
                .then((value) => {
                  result.value = value.action;
                });
            }}
          >
            Confirm during modal
          </button>
          <button onClick={() => dialog?.close()}>Close native blocker</button>
          <OverlayHost host={insideHost} />
        </dialog>
        {mapSignal(mounted, (shown) => (shown ? <OverlayHost host={host} /> : null))}
        <div
          data-second-runtime
          ref={(element: HTMLElement) => {
            const runtime = createRuntime();
            runtime.use(createMeowtail());
            const mount = createWebRenderer(runtime).render(
              <OverlayHost host={otherHost} />,
              element,
            );
            return () => mount.unmount();
          }}
        />
      </Stack>
    );
  },
});
