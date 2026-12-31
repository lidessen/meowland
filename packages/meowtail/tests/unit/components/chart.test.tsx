import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { createMeowtail } from "../../../src/registry";
import { Chart, admitSeries, niceTicks, type ChartSeries } from "../../../src/content";
import { barRect, linePath, valueDomain } from "../../../src/components/chart-scale";

function renderHtml(node: unknown) {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  return createWebRenderer(runtime).renderToHtml(node as never);
}

class FakeResizeObserver {
  private static observers = new Set<{
    element: Element;
    callback: (entries: unknown[]) => void;
  }>();
  private record: { element: Element; callback: (entries: unknown[]) => void } | undefined;
  constructor(private readonly callback: (entries: unknown[]) => void) {}
  observe(element: Element) {
    this.record = { element, callback: this.callback };
    FakeResizeObserver.observers.add(this.record);
  }
  unobserve() {}
  disconnect() {
    if (this.record) FakeResizeObserver.observers.delete(this.record);
  }
  static resize(element: Element, width: number) {
    Object.defineProperty(element, "clientWidth", {
      value: width,
      configurable: true,
      writable: true,
    });
    for (const observer of FakeResizeObserver.observers) {
      if (observer.element === element) observer.callback([{ target: element }]);
    }
  }
}

function mountChart(node: unknown) {
  const window = new Window();
  (window as unknown as { ResizeObserver: unknown }).ResizeObserver = FakeResizeObserver;
  const dom = window as unknown as Record<string, unknown>;
  const keys = [
    "document",
    "window",
    "HTMLElement",
    "SVGElement",
    "Element",
    "Node",
    "KeyboardEvent",
    "FocusEvent",
    "Event",
    "ResizeObserver",
  ] as const;
  const previous = new Map<string, PropertyDescriptor | undefined>();
  for (const key of keys) {
    previous.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value: dom[key], configurable: true, writable: true });
  }
  const host = document.createElement("div");
  document.body.append(host);
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const mounted = createWebRenderer(runtime).render(node as never, host);
  return {
    host,
    document,
    unmount() {
      mounted.unmount();
      host.remove();
      window.close();
      for (const key of keys) {
        const descriptor = previous.get(key);
        if (descriptor) Object.defineProperty(globalThis, key, descriptor);
        else Reflect.deleteProperty(globalThis, key);
      }
    },
  };
}

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const formatUsd = (value: number) => usd.format(value);

test("ticks are round numbers covering the range, and degenerate ranges stay usable", () => {
  expect(niceTicks(0, 51)).toEqual([0, 20, 40, 60]);
  expect(niceTicks(12.4, 26.5)).toEqual([10, 15, 20, 25, 30]);
  expect(niceTicks(0.1, 0.3)).toEqual([0.1, 0.15, 0.2, 0.25, 0.3]);
  expect(niceTicks(0, 0)).toEqual([0, 1]);
  expect(niceTicks(5, 5)[0]).toBeLessThan(5);
  expect(niceTicks(Number.NaN, 1)).toEqual([0, 1]);
});

test("series are admitted at eight, padded or cut to the categories, with bad numbers missing", () => {
  const many = Array.from({ length: 10 }, (_, index) => ({
    id: `s${index}`,
    label: `S${index}`,
    values: [1, Number.NaN, 3, 4],
  }));
  const admitted = admitSeries(many, 3);
  expect(admitted).toHaveLength(8);
  expect(admitted[0]!.values).toEqual([1, null, 3]);
  expect(admitSeries([{ id: "a", label: "A", values: [1] }], 3)[0]!.values).toEqual([
    1,
    null,
    null,
  ]);
});

test("bars start at zero, negative values grow down and missing values draw nothing", () => {
  const series = [{ id: "a", label: "A", values: [10, -5, null] }];
  const ticks = valueDomain(series, true);
  expect(ticks[0]).toBeLessThan(0);
  const frame = { width: 300, height: 100, left: 0, right: 0, top: 0, bottom: 0 };
  const up = barRect(frame, ticks, 3, 1, 0, 0, 10);
  const down = barRect(frame, ticks, 3, 1, 1, 0, -5);
  expect(up.y + up.height).toBeCloseTo(down.y);
  expect(barRect(frame, ticks, 3, 1, 2, 0, null).height).toBe(0);
  // A gap in a line starts a new segment.
  expect(linePath(frame, ticks, [1, null, 2]).match(/M/g)).toHaveLength(2);
});

test("the figure is labelled, the drawing is hidden and the plot is the focus target", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const output = createWebRenderer(runtime).renderToHtml(
    <Chart
      type="bar"
      title="Tasks"
      categories={["A", "B"]}
      series={[{ id: "x", label: "X", values: [1, 2] }]}
    />,
  );
  expect(output).toContain("<figure");
  expect(output).toContain("<figcaption");
  expect(output).toMatch(/role="group" aria-label="Tasks"[^>]*tabindex="0"/);
  expect(output).toMatch(/<svg aria-hidden="true"[^>]*data-slot="chart-svg"/);
  expect(output).toContain('role="status"');
  expect(output).toContain("<details");
});

test("omitting highlightIndex and valueLabels keeps the original DOM without new parts or targets", () => {
  expect(Chart.meta.parts).toContain("highlight");
  expect(Chart.meta.parts).toContain("valueLabel");
  const output = renderHtml(
    <Chart
      type="bar"
      title="Tasks"
      categories={["A", "B"]}
      series={[{ id: "x", label: "X", values: [1, 2] }]}
    />,
  );
  expect(output).not.toContain('data-slot="chart-highlight"');
  expect(output).not.toContain('data-slot="chart-value-label"');
  expect(output).not.toContain("data-target");
  expect(output).toMatch(/aria-describedby="chart-hint-\d+"/);
});

test("invalid highlightIndex values never select a persistent target or fall back", () => {
  const invalid: (number | null | undefined)[] = [
    undefined,
    null,
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    3,
  ];
  for (const index of invalid) {
    const output = renderHtml(
      <Chart
        type="bar"
        title="Spend"
        categories={["Mon", "Tue", "Wed"]}
        highlightIndex={index}
        formatValue={formatUsd}
        series={[{ id: "spend", label: "Spend", values: [100, 200, 300] }]}
      />,
    );
    expect(output).not.toContain("data-target");
    expect(output).not.toContain('data-slot="chart-value-label"');
    expect(output).not.toMatch(/aria-describedby="chart-hint-\d+ chart-highlight-\d+"/);
    expect(output).not.toContain("Mon · Spend:");
    expect(output).not.toContain("Wed · Spend:");
  }
});

test("a valid highlightIndex with null or non-finite value keeps the summary without fake marks", () => {
  for (const bad of [null, Number.NaN, Number.POSITIVE_INFINITY]) {
    const output = renderHtml(
      <Chart
        type="bar"
        title="Spend"
        categories={["Mon", "Tue", "Wed"]}
        highlightIndex={1}
        formatValue={formatUsd}
        series={[{ id: "spend", label: "Spend", values: [100, bad, 300] }]}
      />,
    );
    expect(output).toContain('data-slot="chart-highlight"');
    expect(output).toContain("Tue · Spend: ");
    expect(output).toContain("No value");
    expect(output).toContain("data-missing");
    expect(output).toMatch(/aria-describedby="chart-hint-\d+ chart-highlight-\d+"/);
    expect(output.indexOf('data-slot="chart-highlight"')).toBeLessThan(
      output.indexOf('data-slot="chart-plot"'),
    );
    // No bar gets data-target, and no value label is fabricated.
    expect(output).not.toMatch(/data-target=""[^>]*data-slot="chart-bar"/);
    expect(output).not.toContain('data-slot="chart-value-label"');
  }
});

test("zero is treated as a valid highlightIndex and a valid value", () => {
  const output = renderHtml(
    <Chart
      type="bar"
      title="Spend"
      categories={["Mon", "Tue"]}
      highlightIndex={0}
      formatValue={formatUsd}
      series={[{ id: "spend", label: "Spend", values: [0, 200] }]}
    />,
  );
  expect(output).toContain("Mon · Spend: ");
  expect(output).toContain("$0");
  expect(output).not.toContain("No value");
  expect(output).not.toContain("data-missing");
  expect(output).toContain('data-slot="chart-value-label"');
  expect(output).toMatch(/data-target=""[^>]*data-slot="chart-bar"/);
});

test("multi-series charts ignore highlightIndex and valueLabels including an all-null second series", () => {
  const output = renderHtml(
    <Chart
      type="bar"
      title="Comparison"
      categories={["Mon", "Tue", "Wed"]}
      highlightIndex={1}
      valueLabels="all"
      formatValue={formatUsd}
      series={[
        { id: "a", label: "Primary", values: [100, 200, 300] },
        { id: "b", label: "Empty", values: [null, null, null] },
      ]}
    />,
  );
  expect(output).not.toContain("data-target");
  expect(output).not.toContain('data-slot="chart-value-label"');
  expect(output).not.toMatch(/aria-describedby="chart-hint-\d+ chart-highlight-\d+"/);
  expect(output).toMatch(/<p[^>]*hidden[^>]*data-slot="chart-highlight"/);
});

test("seven-day single-series bar chart with valueLabels=all renders one label per non-missing bar", () => {
  const output = renderHtml(
    <Chart
      type="bar"
      title="Daily spend"
      categories={["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]}
      highlightIndex={3}
      valueLabels="all"
      formatValue={formatUsd}
      series={[{ id: "spend", label: "Spend", values: [1240, 980, 1520, 2150, 1890, 1120, 1460] }]}
    />,
  );
  const labels = output.match(/data-slot="chart-value-label"/g) ?? [];
  expect(labels).toHaveLength(7);
  for (const text of ["$1,240", "$980", "$1,520", "$2,150", "$1,890", "$1,120", "$1,460"]) {
    expect(output).toContain(text);
  }
  const missingOne = renderHtml(
    <Chart
      type="bar"
      title="Daily spend"
      categories={["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]}
      valueLabels="all"
      formatValue={formatUsd}
      series={[{ id: "spend", label: "Spend", values: [1240, null, 1520, 2150, 1890, 1120, 1460] }]}
    />,
  );
  expect(missingOne.match(/data-slot="chart-value-label"/g) ?? []).toHaveLength(6);
});

test("signals switch cleanly between single/multi-series, target updates, data updates, and missing values", async () => {
  const categories = signal<readonly string[]>(["Mon", "Tue", "Wed", "Thu"]);
  const series = signal<readonly ChartSeries[]>([
    { id: "rev", label: "Revenue", values: [100, 200, 300, 400] },
  ]);
  const target = signal<number | null>(1);
  const mounted = mountChart(
    <Chart
      type="line"
      title="Revenue"
      categories={categories}
      series={series}
      highlightIndex={target}
      formatValue={formatUsd}
    />,
  );
  try {
    const plot = mounted.host.querySelector('[data-slot="chart-plot"]')!;
    const highlight = mounted.host.querySelector('[data-slot="chart-highlight"]') as HTMLElement;
    const line = mounted.host.querySelector('[data-slot="chart-line"]')!;
    const marker = mounted.host.querySelector('[data-slot="chart-marker"]')!;
    const targetMarker = mounted.host.querySelector('[data-slot="chart-marker"][data-target]')!;
    const live = mounted.host.querySelector('[role="status"]')!;

    expect(highlight.hidden).toBe(false);
    expect(highlight.textContent).toBe("Tue · Revenue: $200");
    expect(highlight.compareDocumentPosition(plot) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(plot.getAttribute("aria-describedby")).toContain(highlight.id);

    // Move target and update data; existing SVG nodes keep their identity.
    target.value = 3;
    await Promise.resolve();
    expect(highlight.textContent).toBe("Thu · Revenue: $400");
    expect(mounted.host.querySelector('[data-slot="chart-line"]')).toBe(line);
    expect(mounted.host.querySelector('[data-slot="chart-marker"]')).toBe(marker);
    expect(mounted.host.querySelector('[data-slot="chart-marker"][data-target]')).toBe(
      targetMarker,
    );

    series.value = [{ id: "rev", label: "Revenue", values: [100, 200, 300, 550] }];
    await Promise.resolve();
    expect(highlight.textContent).toBe("Thu · Revenue: $550");
    expect(mounted.host.querySelector('[data-slot="chart-value-label"]')?.textContent).toBe("$550");
    expect(mounted.host.querySelector('[data-slot="chart-line"]')).toBe(line);

    // Keyboard cursor, Escape, and blur never clear the persistent target.
    plot.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await Promise.resolve();
    expect(live.textContent).toBe("Mon. Revenue: $100");
    expect(highlight.textContent).toBe("Thu · Revenue: $550");
    plot.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await Promise.resolve();
    expect(live.textContent).toBe("");
    expect(highlight.textContent).toBe("Thu · Revenue: $550");
    plot.dispatchEvent(new FocusEvent("blur"));
    await Promise.resolve();
    expect(highlight.textContent).toBe("Thu · Revenue: $550");

    // Table keeps all values untouched.
    const rows = mounted.host.querySelectorAll("tbody tr");
    expect(rows).toHaveLength(4);
    expect(rows[3]!.textContent).toContain("$550");

    // Invalid target hides summary and drops aria-describedby reference.
    target.value = 9;
    await Promise.resolve();
    expect(highlight.hidden).toBe(true);
    expect(plot.getAttribute("aria-describedby")).not.toContain(highlight.id);

    // Switching back to a valid index with a null value shows No value without marker/label.
    target.value = 2;
    series.value = [{ id: "rev", label: "Revenue", values: [100, 200, null, 550] }];
    await Promise.resolve();
    expect(highlight.hidden).toBe(false);
    expect(highlight.textContent).toBe("Wed · Revenue: No value");
    expect(mounted.host.querySelector('[data-slot="chart-value-label"]')).toBeNull();
    expect(mounted.host.querySelector('[data-slot="chart-marker"][data-target]')).toBeNull();

    // Switching to multi-series (even all-null second series) disables highlight completely.
    series.value = [
      { id: "rev", label: "Revenue", values: [100, 200, 300, 550] },
      { id: "empty", label: "Empty", values: [null, null, null, null] },
    ];
    await Promise.resolve();
    expect(highlight.hidden).toBe(true);
    expect(plot.getAttribute("aria-describedby")).not.toContain(highlight.id);
    expect(mounted.host.querySelector('[data-slot="chart-value-label"]')).toBeNull();
    expect(mounted.host.querySelector('[data-slot="chart-marker"][data-target]')).toBeNull();

    // Switching back to single-series restores highlight and target marker.
    series.value = [{ id: "rev", label: "Revenue", values: [100, 200, 300, 550] }];
    await Promise.resolve();
    expect(highlight.hidden).toBe(false);
    expect(highlight.textContent).toBe("Wed · Revenue: $300");
    expect(mounted.host.querySelector('[data-slot="chart-marker"][data-target]')).not.toBeNull();

    // Shrinking categories makes index 2 still valid; shrinking to 2 makes it out-of-range.
    categories.value = ["Mon", "Tue"];
    await Promise.resolve();
    expect(highlight.hidden).toBe(true);
    expect(plot.getAttribute("aria-describedby")).not.toContain(highlight.id);
  } finally {
    mounted.unmount();
  }
});

test("narrow single-series bar chart with valueLabels=all falls back consistently without overlapping labels", async () => {
  const categories = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const reported = [1260, 1310, 1240, 1380, 1290, 3530, 1170];
  const series = signal<readonly ChartSeries[]>([
    { id: "spend", label: "Spend", values: reported },
  ]);
  const target = signal<number | null>(5);
  const mounted = mountChart(
    <Chart
      type="bar"
      title="Weekly spend"
      categories={categories}
      series={series}
      highlightIndex={target}
      valueLabels="all"
      formatValue={formatUsd}
    />,
  );
  try {
    const plot = mounted.host.querySelector('[data-slot="chart-plot"]')!;
    const highlight = mounted.host.querySelector('[data-slot="chart-highlight"]') as HTMLElement;
    const labels = () =>
      Array.from(mounted.host.querySelectorAll('[data-slot="chart-value-label"]')).map(
        (node) => node.textContent,
      );

    // At 328px content width, the 7 currency labels would collide; only the target label stays.
    FakeResizeObserver.resize(plot, 328);
    await Promise.resolve();
    expect(labels()).toEqual(["$3,530"]);
    expect(
      mounted.host.querySelector('[data-slot="chart-value-label"]')?.hasAttribute("data-target"),
    ).toBe(true);
    expect(highlight.hidden).toBe(false);
    expect(highlight.textContent).toBe("Sat · Spend: $3,530");
    expect(mounted.host.querySelectorAll("tbody tr")).toHaveLength(7);

    // Expanding back to 600px restores all seven formatted labels.
    FakeResizeObserver.resize(plot, 600);
    await Promise.resolve();
    expect(labels()).toEqual([
      "$1,260",
      "$1,310",
      "$1,240",
      "$1,380",
      "$1,290",
      "$3,530",
      "$1,170",
    ]);

    // Shrinking back to 328px with no valid target hides the entire direct label group.
    FakeResizeObserver.resize(plot, 328);
    target.value = null;
    await Promise.resolve();
    expect(labels()).toEqual([]);
    expect(highlight.hidden).toBe(true);
    expect(plot.getAttribute("aria-describedby")).not.toContain(highlight.id);

    // Valid target with missing value at 328px keeps No value summary without fabricating a label.
    target.value = 2;
    series.value = [
      { id: "spend", label: "Spend", values: [1260, 1310, null, 1380, 1290, 3530, 1170] },
    ];
    await Promise.resolve();
    expect(labels()).toEqual([]);
    expect(highlight.hidden).toBe(false);
    expect(highlight.textContent).toBe("Wed · Spend: No value");
    expect(mounted.host.querySelector('[data-slot="chart-bar"][data-target]')).toBeNull();

    // Dynamic data changes recompute collision checks clearly at 460px:
    // short ($300, band 58.3px >= 36px) fits; wide ($353,000, band 54.3px < 64px) collides.
    target.value = 5;
    FakeResizeObserver.resize(plot, 460);
    series.value = [{ id: "spend", label: "Spend", values: [100, 200, 150, 300, 250, 180, 220] }];
    await Promise.resolve();
    expect(labels()).toHaveLength(7);
    series.value = [
      {
        id: "spend",
        label: "Spend",
        values: [126000, 131000, 124000, 138000, 129000, 353000, 117000],
      },
    ];
    await Promise.resolve();
    expect(labels()).toEqual(["$353,000"]);
    expect(highlight.textContent).toBe("Sat · Spend: $353,000");
    target.value = null;
    await Promise.resolve();
    expect(labels()).toEqual([]);
    expect(highlight.hidden).toBe(true);
    series.value = [{ id: "spend", label: "Spend", values: [100, 200, 150, 300, 250, 180, 220] }];
    await Promise.resolve();
    expect(labels()).toHaveLength(7);
  } finally {
    mounted.unmount();
  }
});

test("single-series line chart anchors the target dot to its x-axis category without shifting ticks or swallowing focus", async () => {
  const categories = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const values = [1260, 1310, 1240, 1380, 1290, 3530, 1170];
  const series = signal<readonly ChartSeries[]>([{ id: "spend", label: "Spend", values }]);
  const target = signal<number | null>(5);
  const mounted = mountChart(
    <Chart
      type="line"
      title="Daily trend"
      categories={categories}
      series={series}
      highlightIndex={target}
      valueLabels="highlight"
      formatValue={formatUsd}
      height={160}
    />,
  );
  try {
    const plot = mounted.host.querySelector('[data-slot="chart-plot"]')!;
    const highlight = mounted.host.querySelector('[data-slot="chart-highlight"]') as HTMLElement;
    const seriesGroup = mounted.host.querySelector('[data-slot="chart-series"]')!;
    const anchor = seriesGroup.querySelector(":scope > line") as SVGLineElement;
    const line = seriesGroup.querySelector('[data-slot="chart-line"]')!;
    const cursor = mounted.host.querySelector('[data-slot="chart-cursor"]') as SVGLineElement;
    const expectedTicks = valueDomain([{ id: "spend", label: "Spend", values }], false);
    const tickLabels = Array.from(mounted.host.querySelectorAll('[data-slot="chart-tick"]')).map(
      (node) => node.textContent,
    );
    expect(tickLabels).toEqual(expectedTicks.map(formatUsd));
    expect(highlight.hidden).toBe(false);
    expect(highlight.textContent).toBe("Sat · Spend: $3,530");
    expect(plot.getAttribute("aria-describedby")).toContain(highlight.id);

    // Anchor renders behind the line and markers and separates target from non-target markers.
    const targetCategory = mounted.host.querySelector('[data-slot="chart-category"][data-target]')!;
    expect(targetCategory.textContent).toBe("Sat");
    expect(anchor.getAttribute("data-target")).toBe("");
    expect(anchor.getAttribute("visibility")).toBe("visible");
    expect(anchor.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(anchor.getAttribute("x1")).toBe(targetCategory.getAttribute("x"));
    expect(anchor.getAttribute("x2")).toBe(targetCategory.getAttribute("x"));
    expect(anchor.getAttribute("y2")).toBe(cursor.getAttribute("y2"));
    expect(seriesGroup.querySelectorAll('[data-slot="chart-marker"][data-target]')).toHaveLength(1);
    expect(
      seriesGroup.querySelectorAll('[data-slot="chart-marker"]:not([data-target])'),
    ).toHaveLength(1);

    // Keyboard and pointer cursor move independently without clearing or moving the persistent target.
    plot.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await Promise.resolve();
    expect(cursor.getAttribute("visibility")).toBe("visible");
    expect(cursor.getAttribute("x1")).not.toBe(anchor.getAttribute("x1"));
    expect(anchor.getAttribute("visibility")).toBe("visible");
    expect(highlight.textContent).toBe("Sat · Spend: $3,530");
    plot.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await Promise.resolve();
    expect(cursor.getAttribute("visibility")).toBe("hidden");

    Object.defineProperty(plot, "getBoundingClientRect", {
      value: () => ({ left: 0, width: 600, top: 0, height: 160, right: 600, bottom: 160 }),
      configurable: true,
    });
    plot.dispatchEvent(
      Object.assign(new Event("pointermove", { bubbles: true }), { clientX: 120 }),
    );
    await Promise.resolve();
    expect(cursor.getAttribute("visibility")).toBe("visible");
    expect(cursor.getAttribute("x1")).not.toBe(anchor.getAttribute("x1"));
    expect(highlight.textContent).toBe("Sat · Spend: $3,530");
    plot.dispatchEvent(new Event("pointerleave", { bubbles: true }));
    await Promise.resolve();
    expect(cursor.getAttribute("visibility")).toBe("hidden");

    // Moving target reuses the anchor node; clearing or missing value hides it.
    target.value = 1;
    await Promise.resolve();
    expect(seriesGroup.querySelector(":scope > line")).toBe(anchor);
    const tueX = mounted.host
      .querySelector('[data-slot="chart-category"][data-target]')!
      .getAttribute("x");
    expect(anchor.getAttribute("x1")).toBe(tueX);
    expect(anchor.getAttribute("x2")).toBe(tueX);

    target.value = null;
    await Promise.resolve();
    expect(anchor.getAttribute("visibility")).toBe("hidden");
    expect(anchor.hasAttribute("data-target")).toBe(false);

    target.value = 2;
    series.value = [
      { id: "spend", label: "Spend", values: [1260, 1310, null, 1380, 1290, 3530, 1170] },
    ];
    await Promise.resolve();
    expect(anchor.getAttribute("visibility")).toBe("hidden");
    expect(anchor.hasAttribute("data-target")).toBe(false);

    // Negative values keep the zero baseline marked and anchor valid targets cleanly.
    target.value = 0;
    series.value = [{ id: "spend", label: "Spend", values: [-200, 100, 300, -50, 200, 400, 150] }];
    await Promise.resolve();
    expect(
      mounted.host.querySelector('[data-slot="chart-grid-line"][data-zero="true"]'),
    ).not.toBeNull();
    expect(anchor.getAttribute("visibility")).toBe("visible");
    expect(anchor.getAttribute("data-target")).toBe("");
  } finally {
    mounted.unmount();
  }
});

test("line charts without highlightIndex and bar charts omit the target anchor line", () => {
  const plainLine = renderHtml(
    <Chart
      type="line"
      title="Trend"
      categories={["Mon", "Tue", "Wed"]}
      series={[{ id: "s", label: "S", values: [10, 20, 30] }]}
    />,
  );
  expect(plainLine).not.toMatch(/<g[^>]*data-slot="chart-series"[^>]*><line/);

  const barWithTarget = renderHtml(
    <Chart
      type="bar"
      title="Daily spend"
      categories={["Mon", "Tue", "Wed"]}
      highlightIndex={1}
      valueLabels="all"
      formatValue={formatUsd}
      series={[{ id: "s", label: "S", values: [100, -50, 300] }]}
    />,
  );
  expect(barWithTarget).not.toContain('data-slot="chart-series"');
  expect(barWithTarget).toContain('data-zero="true"');
});
