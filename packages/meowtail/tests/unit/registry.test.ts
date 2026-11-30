import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { renderToHtmlWithRuntime } from "meowjsx/web";
import { Button } from "../../src/components/button";
import { createMeowtail, MeowtailComponent, meowtailComponents } from "../../src/registry";

test("Meowtail styles a self-describing component without a registry", () => {
  const runtime = createRuntime();
  const uninstall = runtime.use(createMeowtail());
  const view = h(Button, { variant: "outline" }, "Continue");
  expect(renderToHtmlWithRuntime(runtime, view)).toContain('data-option-button-variant="outline"');
  uninstall();
  const html = renderToHtmlWithRuntime(runtime, view);
  expect(html).toContain('data-slot="button"');
  expect(html).not.toContain("data-option-button-variant");
});

test("full catalog contains registered functions with metadata", () => {
  const names = meowtailComponents.map((component) => component.meta.name);

  expect(names).toContain("button");
  expect(names).toContain("assistant-view");
  expect(names).toContain("assistant-question");
  expect(names).toContain("chat-question");
  expect(names).not.toContain("presentation");
  expect(new Set(names).size).toBe(names.length);
  expect(MeowtailComponent.Button).toBe("button");
});
