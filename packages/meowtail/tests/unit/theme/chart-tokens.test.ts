import { expect, test } from "bun:test";
import { chartTokens, defineMeowtailTheme } from "../../../src/theme/index";

const theme = defineMeowtailTheme();

const raised = { light: "#ffffff", dark: "#1a1a1a" };
const series = {
  light: ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300", "#6250d6", "#e34948"],
  dark: ["#3987e5", "#d95926", "#199e70", "#c98500", "#d55181", "#008300", "#9085e9", "#e66767"],
};

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((index) => {
    const channel = Number.parseInt(hex.slice(index, index + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
const contrast = (a: string, b: string) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high! + 0.05) / (low! + 0.05);
};

test("the chart series are eight theme variables emitted with the core theme", () => {
  for (let slot = 1; slot <= 8; slot++) {
    const ref = chartTokens[`series${slot}` as "series1"];
    expect(ref.name).toBe(`--chart-series${slot}`);
    expect(theme.cssText).toContain(`${ref.name}:`);
  }
  for (const hex of [...series.light, ...series.dark])
    expect(theme.cssText.toLowerCase()).toContain(hex);
});

test("dark series reach 3:1 on the raised surface; light ones below it are the documented three", () => {
  for (const hex of series.dark) expect(contrast(hex, raised.dark)).toBeGreaterThanOrEqual(3);
  const below = series.light.filter((hex) => contrast(hex, raised.light) < 3);
  // Aqua, yellow and magenta: charts that use them label marks or draw a legend.
  expect(below).toEqual(["#1baf7a", "#eda100", "#e87ba4"]);
  for (const hex of series.light) expect(contrast(hex, raised.light)).toBeGreaterThanOrEqual(2);
});

test("chart theme softens non-zero grid lines, removes the duplicate highlight bar, and steps back non-target line marks", () => {
  const css = theme.cssText;
  const partRule = (part: string, suffix = "") => {
    const escaped = suffix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = css.match(
      new RegExp(
        `\\[data-meowcss-part~="${part}"\\]\\):where\\(:scope,\\*\\)${escaped}\\s*\\{([^}]*)\\}`,
      ),
    );
    expect(match).not.toBeNull();
    return match![1]!;
  };

  // Non-zero horizontal grid lines are dashed to reduce visual ink; the zero baseline stays solid.
  const grid = partRule("chart-grid-line");
  expect(grid).toContain("stroke: var(--ui-line-divider);");
  expect(grid).toContain("stroke-dasharray: 2 4;");
  const zero = partRule("chart-grid-line", '[data-zero="true"]');
  expect(zero).toContain("stroke: var(--ui-line-control);");
  expect(zero).toContain("stroke-dasharray: none;");

  // Summary text aligns without a duplicate left accent bar and uses neutral primary ink for its value.
  const highlight = partRule("chart-highlight");
  expect(highlight).not.toContain("border-inline-start");
  expect(highlight).not.toContain("padding-inline-start");
  const highlightValue = partRule("chart-highlight", " > strong");
  expect(highlightValue).toContain("color: var(--ui-ink-primary);");
  expect(highlightValue).not.toContain("--ui-accent-ink");

  // In-plot target label, marker, and anchor stem carry the single accent focus.
  const targetLabel = partRule("chart-value-label", "[data-target]");
  expect(targetLabel).toContain("fill: var(--ui-accent-ink);");
  const targetMarker = partRule("chart-marker", "[data-target]");
  expect(targetMarker).toContain("fill: var(--ui-accent-base);");
  expect(targetMarker).toContain("stroke-width: 2;");
  const anchorLine = partRule("chart-series", " > line[data-target]");
  expect(anchorLine).toContain("stroke: var(--ui-accent-line);");
  expect(anchorLine).toContain("pointer-events: none;");

  // Non-target line marks step back at rest; non-target markers recover while the interactive cursor is visible.
  expect(css).toMatch(
    /:has\(:where\(\[data-slot="chart-marker"[\s\S]*?\[data-target\]\)\s+:where\(\[data-slot="chart-line"[\s\S]*?stroke-opacity:\s*0\.72;/,
  );
  expect(css).toMatch(
    /:not\(:has\(:where\(\[data-slot="chart-cursor"[\s\S]*?\[visibility="visible"\]\)\)[\s\S]*?chart-marker[\s\S]*?:not\(\[data-target\]\)\s*\{\s*opacity:\s*0\.4;/,
  );
  expect(css).toMatch(
    /@media \(prefers-reduced-motion: reduce\)[\s\S]*?chart-bar[\s\S]*?chart-line[\s\S]*?chart-marker[\s\S]*?transition:\s*none;/,
  );
});
