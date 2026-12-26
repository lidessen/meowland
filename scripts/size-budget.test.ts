import { expect, test } from "bun:test";
import {
  formatCheckLine,
  formatMeasureLine,
  formatSummary,
  isOverBudget,
  parseArgs,
  scopeOfEntry,
  selectTargets,
  summarizeOutcomes,
} from "./size-budget";

const targets: [string, ...unknown[]][] = [
  ["meowtail"],
  ["meowtail/web"],
  ["consumer:Button"],
  ["consumer:form"],
];
const packageOnlyTargets: [string, ...unknown[]][] = [["meowtail"]];
const names = (selected: readonly (readonly [string, ...unknown[]])[]) =>
  selected.map(([name]) => name);

test("--scope accepts package and consumer in both forms", () => {
  expect(parseArgs(["--scope", "package"]).scope).toBe("package");
  expect(parseArgs(["--scope=consumer"]).scope).toBe("consumer");
});

test("--scope rejects missing and invalid values", () => {
  expect(() => parseArgs(["--scope"])).toThrow("Missing value for --scope");
  expect(() => parseArgs(["--scope", "--measure"])).toThrow("Missing value for --scope");
  expect(() => parseArgs(["--scope="])).toThrow("Missing value for --scope");
  expect(() => parseArgs(["--scope", "widget"])).toThrow("Invalid --scope value: widget");
  expect(() => parseArgs(["--scope=widget"])).toThrow("Invalid --scope value: widget");
});

test("scope filters package and consumer targets", () => {
  expect(names(selectTargets(targets, { scope: "package", entries: [] }))).toEqual([
    "meowtail",
    "meowtail/web",
  ]);
  expect(names(selectTargets(targets, { scope: "consumer", entries: [] }))).toEqual([
    "consumer:Button",
    "consumer:form",
  ]);
  expect(names(selectTargets(targets, { scope: undefined, entries: [] }))).toEqual([
    "meowtail",
    "meowtail/web",
    "consumer:Button",
    "consumer:form",
  ]);
  expect(names(selectTargets(targets, { scope: "consumer", entries: ["consumer:form"] }))).toEqual([
    "consumer:form",
  ]);
});

test("cross-scope --entry combinations are rejected", () => {
  expect(() => selectTargets(targets, { scope: "package", entries: ["consumer:Button"] })).toThrow(
    '--entry "consumer:Button" is outside --scope package',
  );
  expect(() => selectTargets(targets, { scope: "consumer", entries: ["meowtail/web"] })).toThrow(
    '--entry "meowtail/web" is outside --scope consumer',
  );
});

test("unknown --entry values and empty selections are rejected", () => {
  expect(() => selectTargets(targets, { scope: undefined, entries: ["missing"] })).toThrow(
    "Unknown entry for --entry: missing",
  );
  expect(() => selectTargets(packageOnlyTargets, { scope: "consumer", entries: [] })).toThrow(
    "Empty selection for --scope consumer",
  );
  expect(() => selectTargets([] as [string][], { scope: undefined, entries: [] })).toThrow(
    "Empty selection",
  );
});

test("--measure and --attribute keep their parsing and output formats", () => {
  const options = parseArgs([
    "--measure",
    "--attribute",
    "--scope",
    "consumer",
    "--entry",
    "consumer:Button",
    "--top",
    "3",
  ]);
  expect(options).toEqual({
    help: false,
    measure: true,
    attribute: true,
    entries: ["consumer:Button"],
    top: 3,
    scope: "consumer",
  });
  expect(names(selectTargets(targets, options))).toEqual(["consumer:Button"]);
  expect(formatMeasureLine("meowtail/web", { initial: 7900, lazy: 84500 })).toBe(
    "meowtail/web initial 7900 lazy 84500",
  );
  expect(
    formatCheckLine("meowtail/web", { initial: 7900, lazy: 84500 }, { initial: 8000, lazy: 90000 }),
  ).toBe("meowtail/web initial 7900 / 8000, lazy 84500 / 90000 gzip bytes");
  expect(formatCheckLine("meowtail/icons", { initial: 100, lazy: 0 }, { initial: 200 })).toBe(
    "meowtail/icons initial 100 / 200 gzip bytes",
  );
  expect(formatCheckLine("consumer:Button", { initial: 101, lazy: 0 }, { initial: 100 })).toBe(
    "consumer:Button initial 101 / 100 gzip bytes  OVER BUDGET",
  );
  expect(() => parseArgs(["--entry", "meowtail"])).toThrow("--entry and --top require --attribute");
  expect(() => parseArgs(["--top", "5"])).toThrow("--entry and --top require --attribute");
});

test("over budget checks both initial and lazy limits", () => {
  expect(isOverBudget({ initial: 100, lazy: 0 }, { initial: 100 })).toBe(false);
  expect(isOverBudget({ initial: 101, lazy: 0 }, { initial: 100 })).toBe(true);
  expect(isOverBudget({ initial: 100, lazy: 50 }, { initial: 100, lazy: 50 })).toBe(false);
  expect(isOverBudget({ initial: 100, lazy: 51 }, { initial: 100, lazy: 50 })).toBe(true);
});

test("summary counts passed and over-budget entries separately by scope", () => {
  expect(scopeOfEntry("meowtail")).toBe("package");
  expect(scopeOfEntry("meowtail/components-manifest.json")).toBe("package");
  expect(scopeOfEntry("consumer:dashboard")).toBe("consumer");
  const counts = summarizeOutcomes([
    { name: "meowtail", overBudget: false },
    { name: "consumer:Button", overBudget: false },
    { name: "meowtail/web", overBudget: true },
    { name: "consumer:form", overBudget: false },
    { name: "consumer:dashboard", overBudget: true },
  ]);
  expect(counts).toEqual({
    package: { passed: 1, failed: 1 },
    consumer: { passed: 2, failed: 1 },
  });
  expect(formatSummary(counts)).toBe(
    ["summary:", "  package: 1 passed, 1 over budget", "  consumer: 2 passed, 1 over budget"].join(
      "\n",
    ),
  );
});

test("scoped summary omits the unchecked group", () => {
  const counts = summarizeOutcomes([
    { name: "meowtail", overBudget: false },
    { name: "consumer:form", overBudget: true },
  ]);
  expect(formatSummary(counts, "package")).toBe(
    ["summary:", "  package: 1 passed, 0 over budget"].join("\n"),
  );
  expect(formatSummary(counts, "consumer")).toBe(
    ["summary:", "  consumer: 0 passed, 1 over budget"].join("\n"),
  );
});
