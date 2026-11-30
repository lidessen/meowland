import { expect, test } from "bun:test";
import { createRuntime } from "meowjsx";
import { Button } from "../../src/components/button";
import {
  createMeowtail,
  installMeowtail,
  MeowtailComponent,
  meowtailComponents,
} from "../../src/registry";

test("Meowtail factory registers only explicitly selected component functions", () => {
  const runtime = createRuntime({ plugins: [createMeowtail({ components: [Button] })] });

  expect(runtime.registry.list()).toEqual([Button]);
  expect(runtime.registry.get("button")).toBe(Button);
  expect(runtime.registry.get("code-block")).toBeUndefined();
});

test("Meowtail installer applies the same explicit component selection", () => {
  const runtime = createRuntime();
  const uninstall = installMeowtail({ components: [Button] }, runtime);

  expect(runtime.registry.list()).toEqual([Button]);
  uninstall();
  expect(runtime.registry.list()).toEqual([]);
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
