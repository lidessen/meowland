import { expect, test } from "bun:test";
import { doodleUiTokenValues } from "../../../src/theme";

const latinFallbacks = ["-apple-system", "BlinkMacSystemFont", "Segoe UI", "system-ui"];
const cjkFallbacks = [
  '"PingFang SC"',
  '"Hiragino Sans GB"',
  '"Microsoft YaHei"',
  '"Noto Sans CJK SC"',
];

test("Doodle keeps Geist optional while placing Latin system faces before CJK fallbacks", () => {
  const stacks = [
    doodleUiTokenValues.type.sans,
    doodleUiTokenValues.type.display,
    doodleUiTokenValues.type.reading,
  ];
  for (const stack of stacks) {
    const at = (family: string) => stack.indexOf(family);
    expect(at('"Geist Variable"')).toBe(0);
    expect(at("Geist")).toBeGreaterThan(at('"Geist Variable"'));
    for (const fallback of latinFallbacks) {
      expect(at(fallback), fallback).toBeGreaterThan(at("Geist"));
      expect(at(fallback), fallback).toBeLessThan(at('"PingFang SC"'));
    }
    for (const fallback of cjkFallbacks) expect(at(fallback), fallback).toBeGreaterThan(-1);
    expect(stack.endsWith("sans-serif")).toBe(true);
  }
});
