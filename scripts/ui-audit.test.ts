import { describe, expect, test } from "bun:test";
import {
  compositeOver,
  contrastRatio,
  findHeightParityIssues,
  parseCssColor,
  parseShard,
  selectShard,
} from "./ui-audit-core.ts";

describe("UI audit helpers", () => {
  test("parses and validates shards", () => {
    expect(parseShard("1/6")).toEqual({ index: 1, total: 6 });
    for (const value of ["0/6", "7/6", "bad"]) expect(() => parseShard(value)).toThrow();
  });
  test("partitions round robin without duplicates", () => {
    const items = Array.from({ length: 17 }, (_, i) => i);
    const shards = Array.from({ length: 6 }, (_, i) =>
      selectShard(items, { index: i + 1, total: 6 }),
    );
    expect(shards.flat().sort((a, b) => a - b)).toEqual(items);
    expect(
      Math.max(...shards.map((s) => s.length)) - Math.min(...shards.map((s) => s.length)),
    ).toBeLessThanOrEqual(1);
  });
  test("parses CSS colors and composites contrast", () => {
    expect(parseCssColor("rgb(0, 0, 0)")).toEqual({ r: 0, g: 0, b: 0, a: 1 });
    expect(parseCssColor("rgba(255, 0, 0, 0.5)")?.a).toBe(0.5);
    expect(parseCssColor("color(srgb 1 0.5 0 / 0.5)")).toEqual({ r: 255, g: 127.5, b: 0, a: 0.5 });
    expect(parseCssColor("transparent")?.a).toBe(0);
    const black = parseCssColor("rgb(0 0 0)")!;
    const white = parseCssColor("rgb(255 255 255)")!;
    expect(contrastRatio(black, white)).toBeCloseTo(21);
    expect(contrastRatio(white, white)).toBe(1);
    expect(compositeOver({ ...black, a: 0.5 }, white).r).toBe(127.5);
    expect(contrastRatio({ ...black, a: 0.5 }, { r: 20, g: 20, b: 20, a: 1 })).toBeLessThan(3);
  });
  test("flags large relative height differences only", () => {
    const slots = [42, 100, 200].map((height, index) => ({
      slot: "item",
      index,
      width: 100,
      height,
      text: "",
    }));
    const other = [852, 115, 230].map((height, index) => ({ ...slots[index]!, height }));
    expect(findHeightParityIssues(slots, other).map((issue) => issue.index)).toEqual([0]);
  });
});
