import { expect, test } from "bun:test";
import { defineController } from "../../../src/internal/controller";

interface Sample {
  isOn(): boolean;
  getItems(): string[];
  setValue(value: number, options?: { reason?: string }): boolean;
  open(): Promise<{ reason: string; source: string }>;
}
const sample = () =>
  defineController<Sample>("Sample", {
    isOn: false,
    getItems: () => [],
    setValue: false,
    open: () => Promise.resolve({ reason: "unmount", source: "programmatic" }),
  });
const implementation = (log: unknown[] = []): Sample => ({
  isOn: () => true,
  getItems: () => ["a"],
  setValue: (value, options) => {
    log.push([value, options]);
    return true;
  },
  open: () => Promise.resolve({ reason: "escape-key", source: "keyboard" }),
});

test("an unbound controller returns each method's default and fresh values", async () => {
  const controller = sample().create();
  expect(controller.isOn()).toBe(false);
  expect(controller.setValue(1)).toBe(false);
  expect(controller.getItems()).toEqual([]);
  expect(controller.getItems()).not.toBe(controller.getItems());
  expect(await controller.open()).toEqual({ reason: "unmount", source: "programmatic" });
});

test("a bound controller forwards arguments and results to the mounted implementation", async () => {
  const definition = sample();
  const controller = definition.create();
  const log: unknown[] = [];
  definition.bind(controller, implementation(log));
  expect(controller.isOn()).toBe(true);
  expect(controller.getItems()).toEqual(["a"]);
  expect(controller.setValue(2, { reason: "imperative" })).toBe(true);
  expect(log).toEqual([[2, { reason: "imperative" }]]);
  expect((await controller.open()).reason).toBe("escape-key");
});

test("unbinding restores the defaults and frees the controller for another mount", () => {
  const definition = sample();
  const controller = definition.create();
  const unbind = definition.bind(controller, implementation());
  unbind();
  expect(controller.isOn()).toBe(false);
  expect(definition.get(controller)).toBeUndefined();
  definition.bind(controller, implementation());
  expect(controller.isOn()).toBe(true);
});

test("a second mount of one controller throws the single-mount error", () => {
  const definition = sample();
  const controller = definition.create();
  definition.bind(controller, implementation());
  expect(() => definition.bind(controller, implementation())).toThrow(
    "A Sample controller can control one mounted Sample",
  );
  expect(() => definition.bind(controller, implementation(), "Other")).toThrow(
    "A Sample controller can control one mounted Other",
  );
  const vowel = defineController<Sample>("Input", {
    isOn: false,
    getItems: () => [],
    setValue: false,
    open: () => Promise.resolve({ reason: "unmount", source: "programmatic" }),
  });
  const owned = vowel.create();
  vowel.bind(owned, implementation());
  expect(() => vowel.bind(owned, implementation())).toThrow(
    "An Input controller can control one mounted Input",
  );
});

test("a stale unbind never drops a newer binding", () => {
  const definition = sample();
  const controller = definition.create();
  const first = implementation();
  const unbindFirst = definition.bind(controller, first);
  unbindFirst();
  const second = implementation();
  definition.bind(controller, second);
  unbindFirst();
  expect(definition.get(controller)).toBe(second);
  expect(controller.isOn()).toBe(true);
});

test("binding without a controller is a no-op and controllers are independent", () => {
  const definition = sample();
  expect(definition.bind(undefined, implementation())()).toBeUndefined();
  const one = definition.create();
  const other = definition.create();
  definition.bind(one, implementation());
  expect(one.isOn()).toBe(true);
  expect(other.isOn()).toBe(false);
});
