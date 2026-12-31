import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { renderToHtmlWithRuntime } from "meowjsx/web";
import { Button } from "../../src/components/button";
import { createMeowtail, MeowtailComponent, meowtailComponents } from "../../src/registry";

test("Meowtail components are self-describing with or without the optional runtime plugin", () => {
  const runtime = createRuntime();
  const view = h(Button, { variant: "outline" }, "Continue");
  const plain = renderToHtmlWithRuntime(runtime, view);
  expect(plain).toContain('data-slot="button"');
  expect(plain).toContain('data-option-button-variant="outline"');
  expect(plain).toContain('data-option-button-tone="neutral"');
  expect(plain).toContain('data-option-button-size="default"');
  const uninstall = runtime.use(createMeowtail());
  expect(renderToHtmlWithRuntime(runtime, view)).toContain('data-option-button-variant="outline"');
  uninstall();
  expect(renderToHtmlWithRuntime(runtime, view)).toBe(plain);
});

test("the registry catalog lists core and content components without binding to chat", () => {
  const names = meowtailComponents.map((component) => component.meta.name);

  expect(names).toContain("button");
  expect(names).toContain("code-block");
  expect(names).toContain("markdown");
  expect(names).not.toContain("assistant-view");
  expect(names).not.toContain("assistant-question");
  expect(names).not.toContain("question");
  expect(names).not.toContain("presentation");
  expect(new Set(names).size).toBe(names.length);
  expect(MeowtailComponent.Button).toBe("button");
});
