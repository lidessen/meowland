import { describe, expect, test } from "bun:test";
import { createPartDescriptor } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineOptions } from "meowcss";
import {
  defineStyleProps,
  optionAttributes,
  styleProps,
  type StylePropsBinding,
} from "meowcss/meowjsx";

const options = defineOptions("pure-option", {
  variant: ["primary", "quiet"],
  size: ["small", "normal"],
});
const binding = defineStyleProps(options, {
  defaults: { variant: "primary", size: "normal" },
  parts: ["root", "icon"],
});
const buttonMeta = {
  name: "pure-button",
  parts: ["root", "label", "icon"],
  style: binding,
} as const;
const root = createPartDescriptor("pure-button", "root", { variant: "quiet" }, buttonMeta);
const icon = createPartDescriptor("pure-button", "icon", { size: "small" }, buttonMeta);
const label = createPartDescriptor("pure-button", "label", { variant: "quiet" }, buttonMeta);
const popoverMeta = { name: "pure-popover", parts: ["trigger"] } as const;
const trigger = createPartDescriptor("pure-popover", "trigger", { variant: "quiet" }, popoverMeta);

describe("pure optionAttributes and styleProps helpers", () => {
  test("optionAttributes fills defaults, accepts explicit and inherited values and validates choices", () => {
    expect(optionAttributes(binding)).toEqual({
      "data-option-pure-option-variant": "primary",
      "data-option-pure-option-size": "normal",
    });
    expect(optionAttributes(binding, { variant: "quiet" })).toEqual({
      "data-option-pure-option-variant": "quiet",
      "data-option-pure-option-size": "normal",
    });
    expect(optionAttributes(binding, {}, { size: "small" })).toEqual({
      "data-option-pure-option-variant": "primary",
      "data-option-pure-option-size": "small",
    });
    expect(optionAttributes(binding, { size: "small" }, { size: "normal" })).toEqual({
      "data-option-pure-option-variant": "primary",
      "data-option-pure-option-size": "small",
    });
    expect(optionAttributes(binding, { variant: "quiet", size: "small" })).toEqual({
      "data-option-pure-option-variant": "quiet",
      "data-option-pure-option-size": "small",
    });
    expect(() => optionAttributes(binding, { variant: "loud" })).toThrow(
      "Invalid style option variant: loud",
    );
  });

  test("optionAttributes derives reactive attribute values from Signal inputs", () => {
    const variant = signal<"primary" | "quiet">("quiet");
    const attributes = optionAttributes(binding, { variant });
    const value = attributes["data-option-pure-option-variant"];
    expect(value && typeof value === "object" ? value.value : value).toBe("quiet");
    variant.value = "primary";
    expect(value && typeof value === "object" ? value.value : value).toBe("primary");
  });

  test("styleProps emits data-option attributes for bound parts and skips unbound parts", () => {
    expect(styleProps(root)).toEqual({
      "data-option-pure-option-variant": "quiet",
      "data-option-pure-option-size": "normal",
    });
    expect(styleProps(root, { size: "small" })).toEqual({
      "data-option-pure-option-variant": "quiet",
      "data-option-pure-option-size": "small",
    });
    expect(styleProps(icon)).toEqual({
      "data-option-pure-option-variant": "primary",
      "data-option-pure-option-size": "small",
    });
    expect(styleProps(label, { variant: "quiet" })).toEqual({});
  });

  test("styleProps emits composed data-meowcss-part and inner component option attributes", () => {
    expect(styleProps([trigger, root], { size: "small" })).toEqual({
      "data-meowcss-part": "pure-popover-trigger",
      "data-option-pure-option-variant": "quiet",
      "data-option-pure-option-size": "small",
    });
    expect(() => styleProps([])).toThrow("Expected at least one part descriptor");
  });

  test("styleProps rejects bound parts that the component metadata does not declare", () => {
    const invalid = defineStyleProps(options, {
      defaults: { variant: "primary", size: "normal" },
      parts: ["missing"],
    });
    const meta = { name: "invalid-pure", parts: ["root"], style: invalid } as const;
    const descriptor = createPartDescriptor("invalid-pure", "root", {}, meta);
    expect(() => styleProps(descriptor)).toThrow("Unknown bound part: missing");
  });

  test("optionAttributes can be called with a binding after declaration", () => {
    const declared: StylePropsBinding<typeof options> = binding;
    expect(optionAttributes(declared, { variant: "quiet" })).toEqual({
      "data-option-pure-option-variant": "quiet",
      "data-option-pure-option-size": "normal",
    });
  });
});
