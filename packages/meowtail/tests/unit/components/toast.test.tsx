import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { Toast, ToastTitle, ToastDescription, ToastAction } from "../../../src/components/toast";

test("toast exposes content and action parts without duplicating live announcements", () => {
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <Toast priority="high">
      <ToastTitle>Save failed</ToastTitle>
      <ToastDescription>Try again.</ToastDescription>
      <ToastAction>Retry</ToastAction>
    </Toast>,
  );
  expect(html).toContain('data-priority="high"');
  expect(html).toContain('data-slot="toast-title"');
  expect(html).toContain('data-slot="toast-action"');
  expect(html).not.toContain('role="alert"');
});
