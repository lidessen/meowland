import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogCancel,
  AlertDialogAction,
} from "../../../src/components/alert-dialog";
import { createMeowtail } from "../../../src/registry";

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
