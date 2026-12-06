import { describe, expect, test } from "bun:test";
import {
  compositeOver,
  contrastRatio,
  evaluateDomBudget,
  findAbnormalWraps,
  findClippedElements,
  findHeightParityIssues,
  findSiblingOverlaps,
  parseCssColor,
  parseShard,
  selectShard,
  summarizeFindings,
  type AuditFinding,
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
  test("detects sibling overlaps with strict size and ratio thresholds", () => {
    const box = {
      parentKey: "a",
      selector: "first",
      left: 0,
      top: 0,
      right: 100,
      bottom: 100,
      text: "First",
    };
    const second = {
      ...box,
      selector: "second",
      left: 90,
      top: 90,
      right: 110,
      bottom: 110,
      text: "Second",
    };
    expect(findSiblingOverlaps([box, second])).toEqual([
      {
        parentKey: "a",
        first: "first",
        second: "second",
        overlapWidth: 10,
        overlapHeight: 10,
        overlapRatio: 0.25,
        text: "First / Second",
      },
    ]);
    expect(findSiblingOverlaps([box, { ...second, parentKey: "b" }])).toEqual([]);
    expect(findSiblingOverlaps([box, { ...second, left: 96 }])).toEqual([]);
    expect(findSiblingOverlaps([box, second], { minOverlapRatio: 0.25 })).toEqual([]);
    expect(findSiblingOverlaps([box, second], { minOverlapPx: 10 })).toEqual([]);
    expect(findSiblingOverlaps([box, second], { minOverlapPx: 0, minOverlapRatio: 0 }).length).toBe(
      1,
    );
    expect(findSiblingOverlaps([box, { ...second, right: second.left }])).toEqual([]);
    expect(findSiblingOverlaps([box, { ...second, left: 100 }])).toEqual([]);
  });
  test("detects clipping with a configurable strict tolerance", () => {
    const element = { selector: "button", scrollWidth: 103, clientWidth: 100, text: "Action" };
    expect(findClippedElements([element])).toEqual([element]);
    expect(
      findClippedElements([
        { ...element, scrollWidth: 102 },
        { ...element, clientWidth: 0 },
      ]),
    ).toEqual([]);
    expect(findClippedElements([element], 3)).toEqual([]);
    expect(findClippedElements([element], 0)).toEqual([element]);
  });
  test("detects wrapping with a configurable strict line ratio", () => {
    const element = { selector: "tab", height: 39, lineHeight: 20, text: "Label" };
    expect(findAbnormalWraps([element])).toEqual([element]);
    expect(
      findAbnormalWraps([
        { ...element, height: 38 },
        { ...element, lineHeight: 0 },
      ]),
    ).toEqual([]);
    expect(findAbnormalWraps([element], 2)).toEqual([]);
    expect(findAbnormalWraps([element], 1)).toEqual([element]);
  });
  test("evaluates DOM budget at strict default and custom boundaries", () => {
    expect([3000, 3001, 5000, 5001].map((count) => evaluateDomBudget(count))).toEqual([
      null,
      "warn",
      "warn",
      "error",
    ]);
    expect(
      [10, 11, 21].map((count) => evaluateDomBudget(count, { warnAt: 10, errorAt: 20 })),
    ).toEqual([null, "warn", "error"]);
  });
  test("summarizes all categories and severities", () => {
    const base: AuditFinding = {
      target: "/",
      engine: "chromium",
      scheme: "light",
      viewport: "desktop",
      category: "overlap",
      severity: "error",
      message: "Overlap",
    };
    expect(summarizeFindings([base, { ...base, category: "perf", severity: "warn" }], 2)).toEqual({
      targetCount: 2,
      errorCount: 1,
      warnCount: 1,
      byCategory: {
        runtime: 0,
        iframe: 0,
        overflow: 0,
        contrast: 0,
        "height-parity": 0,
        interaction: 0,
        overlap: 1,
        clipping: 0,
        wrap: 0,
        structure: 0,
        perf: 1,
      },
    });
  });
});
