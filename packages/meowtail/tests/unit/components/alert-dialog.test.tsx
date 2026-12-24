import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "../../../src/components/dialog";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogCancel,
  AlertDialogAction,
} from "../../../src/components/alert-dialog";
import { createMeowtail } from "../../../src/registry";
import { mountComponent } from "./mount";

test("alertdialog keeps its native role, modal state and named message in static markup", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const html = createWebRenderer(runtime).renderToHtml(
    <AlertDialog id="remove">
      <AlertDialogContent keepMounted>
        <AlertDialogTitle>Remove item</AlertDialogTitle>
        <AlertDialogDescription>The item cannot be recovered.</AlertDialogDescription>
        <AlertDialogCancel>Cancel</AlertDialogCancel>
        <AlertDialogAction>Remove</AlertDialogAction>
      </AlertDialogContent>
    </AlertDialog>,
  );
  expect(html).toContain('role="alertdialog"');
  expect(html).toContain('aria-modal="true"');
  expect(html).toContain('aria-labelledby="remove-title"');
  expect(html).toContain('aria-describedby="remove-description"');
  expect(html).toContain('data-slot="alert-dialog-content"');
});

test("nested alert focuses Cancel and returns to the trigger that opened it", async () => {
  let backdropAttempts = 0;
  const { host, unmount } = mountComponent(
    <Dialog>
      <DialogTrigger id="open-review">Review</DialogTrigger>
      <DialogContent keepMounted aria-label="Review">
        <AlertDialog
          onDismissAttempt={({ reason }) => {
            if (reason === "outside-press") backdropAttempts++;
          }}
        >
          <AlertDialogTrigger id="open-alert">Remove from review</AlertDialogTrigger>
          <AlertDialogTrigger id="open-selection">Remove from selection</AlertDialogTrigger>
          <AlertDialogContent keepMounted aria-label="Remove item">
            <AlertDialogAction>Remove</AlertDialogAction>
            <AlertDialogCancel id="cancel-alert" />
          </AlertDialogContent>
        </AlertDialog>
        <DialogClose id="close-review" />
      </DialogContent>
    </Dialog>,
  );
  const document = host.ownerDocument;
  const [outer, inner] = host.querySelectorAll("dialog");
  const openReview = host.querySelector<HTMLButtonElement>("#open-review")!;
  const openAlert = host.querySelector<HTMLButtonElement>("#open-alert")!;
  const openSelection = host.querySelector<HTMLButtonElement>("#open-selection")!;
  const cancelAlert = host.querySelector<HTMLButtonElement>("#cancel-alert")!;
  const previousOverflow = document.body.style.overflow;
  try {
    openReview.focus();
    openReview.click();
    await Promise.resolve();
    expect(document.activeElement).toBe(openAlert);
    openAlert.click();
    await Promise.resolve();
    expect(outer!.open).toBe(true);
    expect(inner!.open).toBe(true);
    expect(document.activeElement).toBe(cancelAlert);

    const view = document.defaultView!;
    inner!.dispatchEvent(
      new view.PointerEvent("pointerdown", { bubbles: true, clientX: -1, clientY: -1 }),
    );
    expect(backdropAttempts).toBe(1);
    expect(inner!.open).toBe(true);
    cancelAlert.dispatchEvent(new view.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(inner!.open).toBe(false);
    expect(outer!.open).toBe(true);
    expect(document.body.style.overflow).toBe("hidden");
    expect(document.activeElement).toBe(openAlert);

    await Promise.resolve();
    openSelection.click();
    await Promise.resolve();
    cancelAlert.click();
    expect(inner!.open).toBe(false);
    expect(document.activeElement).toBe(openSelection);

    host.querySelector<HTMLButtonElement>("#close-review")!.click();
    expect(outer!.open).toBe(false);
    expect(document.body.style.overflow).toBe(previousOverflow);
    expect(document.activeElement).toBe(openReview);
  } finally {
    unmount();
  }
});
