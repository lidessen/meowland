import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { Alert } from "meowtail";
import { createMeowtail } from "meowtail/registry";
import { AlertDescription, AlertActions, AlertTitle } from "meowtail";
import { defineMeowtailTheme } from "../../../src/theme";

const theme = defineMeowtailTheme();
function web() {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  return createWebRenderer(runtime);
}

test("Alert bar is one compact status line with an end action", () => {
  const html = web().renderToHtml(
    <Alert layout="bar" tone="warning">
      <AlertDescription>Last submission unverified; draft kept.</AlertDescription>
      <AlertActions>{<button type="button">View receipt</button>}</AlertActions>
    </Alert>,
  );
  expect(html).toContain('data-option-alert-layout="bar"');
  expect(html).toContain('data-option-alert-tone="warning"');
  expect(html).toContain('data-option-alert-marker="dot"');
  expect(html).toContain('role="status"');
  expect(html).toContain('data-slot="alert-description"');
  expect(html).toContain('data-slot="alert-actions"');
  expect(html).toContain("View receipt");
});

test("a neutral bar can omit the status dot", () => {
  const html = web().renderToHtml(
    <Alert layout="bar" tone="neutral" marker="none">
      <AlertDescription>Saved on this device only.</AlertDescription>
    </Alert>,
  );
  expect(html).toContain('data-option-alert-tone="neutral"');
  expect(html).toContain('data-option-alert-marker="none"');
  expect(html).toContain('role="status"');
  expect(theme.cssText).toContain('[data-option-alert-tone="neutral"]');
  expect(theme.cssText).toContain('[data-option-alert-marker="none"]');
  expect(theme.cssText).toContain("content: none");
});

test("Alert layout defaults to the block form", () => {
  const html = web().renderToHtml(
    <Alert>
      <AlertTitle>{"Saved"}</AlertTitle>
      <AlertDescription>Draft kept.</AlertDescription>
    </Alert>,
  );
  expect(html).toContain('data-option-alert-layout="block"');
  expect(html).toContain('data-slot="alert-title"');
});
