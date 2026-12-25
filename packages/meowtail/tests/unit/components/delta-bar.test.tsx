import { expect, mock, test } from "bun:test";
import { Window } from "happy-dom";
import { auditCSS } from "meowcss";
import { createRuntime, h, type Child } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { createMeowtail, DeltaBar } from "../../../src/index";
import {
  defineMeowtailTheme,
  doodlePreset,
  doodleUiTokenValues,
  irisPreset,
  irisUiTokenValues,
  journalPreset,
  journalUiTokenValues,
  meowPreset,
  meowUiTokenValues,
  ottrPreset,
  ottrUiTokenValues,
  pinePreset,
  pineUiTokenValues,
  standardAuditRules,
  standardPreset,
  standardUiTokenValues,
} from "../../../src/theme";
import { deltaBarStyles } from "../../../src/theme/components/delta-bar.styles";

function renderer() {
  return createWebRenderer(createRuntime({ plugins: [createMeowtail()] }));
}

function html(view: Child) {
  return renderer().renderToHtml(view);
}

const allThemes = [
  ["standard", standardPreset, standardUiTokenValues],
  ["journal", journalPreset, journalUiTokenValues],
  ["meow", meowPreset, meowUiTokenValues],
  ["ottr", ottrPreset, ottrUiTokenValues],
  ["doodle", doodlePreset, doodleUiTokenValues],
  ["pine", pinePreset, pineUiTokenValues],
  ["iris", irisPreset, irisUiTokenValues],
] as const;

function parseColor(value: string): [number, number, number] {
  const hex = /^#(\w{2})(\w{2})(\w{2})$/.exec(value);
  if (hex) return [parseInt(hex[1]!, 16), parseInt(hex[2]!, 16), parseInt(hex[3]!, 16)];
  const rgb = /^rgb\((\d+) (\d+) (\d+)\)$/.exec(value);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  throw new Error(`Unreadable color ${value}`);
}

function luminance([r, g, b]: [number, number, number]): number {
  const [lr, lg, lb] = [r, g, b].map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lr! + 0.7152 * lg! + 0.0722 * lb!;
}

function contrastRatio(foreground: string, background: string): number {
  const [light, dark] = [luminance(parseColor(foreground)), luminance(parseColor(background))].sort(
    (a, b) => b - a,
  );
  return (light! + 0.05) / (dark! + 0.05);
}

test("a shared limit gives signed marks proportional widths without a minimum", () => {
  const positive = html(<DeltaBar value={25} maxAbs={100} />);
  expect(positive).toContain('data-delta-status="value"');
  expect(positive).toContain("--delta-bar-width: 12.5%");
  expect(positive).toContain(">+25<");

  const negative = html(<DeltaBar value={-50} maxAbs={100} />);
  expect(negative).toContain(" data-negative ");
  expect(negative).toContain("--delta-bar-width: 25%");
  expect(negative).toContain(">−50<");
  expect(html(<DeltaBar value={0.001} maxAbs={1} />)).toContain("--delta-bar-width: 0.05%");
});

test("zero, missing data and invalid inputs have distinct text and no fill", () => {
  const formatValue = mock((magnitude: number) => `$${magnitude}`);
  const cases = [
    [-0, 0, "zero", "$0"],
    [0, 100, "zero", "$0"],
    [null, 100, "missing", "No reading"],
    [NaN, 100, "invalid", "Bad reading"],
    [Infinity, 100, "invalid", "Bad reading"],
    [-Infinity, 100, "invalid", "Bad reading"],
    [0, -1, "invalid", "Bad reading"],
    [1, NaN, "invalid", "Bad reading"],
    [1, Infinity, "invalid", "Bad reading"],
  ] as const;
  for (const [value, maxAbs, state, label] of cases) {
    const output = html(
      <DeltaBar
        value={value}
        maxAbs={maxAbs}
        formatValue={formatValue}
        missingLabel="No reading"
        invalidLabel="Bad reading"
      />,
    );
    expect(output).toContain(`data-delta-status="${state}"`);
    expect(output).toContain("--delta-bar-width: 0%");
    expect(output).toContain(`>${label}<`);
  }
  expect(formatValue.mock.calls).toEqual([[0], [0]]);
});

test("overflow saturates only the mark and formats the full magnitude", () => {
  const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format;
  for (const [value, maxAbs, text] of [
    [-125, 100, "−$125.00"],
    [25, 0, "+$25.00"],
  ] as const) {
    const output = html(<DeltaBar value={value} maxAbs={maxAbs} formatValue={money} />);
    expect(output).toContain('data-delta-status="overflow"');
    expect(output).toContain("--delta-bar-width: 50%");
    expect(output).toContain(`>${text}<`);
  }
});

test("the mounted mark and label update from both signals", async () => {
  const window = new Window();
  const host = window.document.createElement("div") as unknown as HTMLElement;
  const value = signal<number | null>(25);
  const maxAbs = signal(100);
  const globals = ["document", "HTMLElement"] as const;
  const previous = Object.getOwnPropertyDescriptors(globalThis);
  for (const key of globals) {
    Object.defineProperty(globalThis, key, { configurable: true, value: window[key] });
  }
  try {
    const mount = renderer().render(<DeltaBar value={value} maxAbs={maxAbs} />, host);

    const root = host.firstElementChild!;
    expect(root.textContent).toBe("+25");
    maxAbs.value = 50;
    await Promise.resolve();
    expect(root.innerHTML).toContain("--delta-bar-width: 25%");
    value.value = -100;
    maxAbs.value = 200;
    await Promise.resolve();
    expect(host.firstElementChild).toBe(root);
    expect(root.textContent).toBe("−100");
    expect(root.getAttribute("data-delta-status")).toBe("value");
    expect(root.innerHTML).toContain("--delta-bar-width: 25%");
    value.value = null;
    await Promise.resolve();
    expect(root.textContent).toBe("No value");
    expect(root.getAttribute("data-delta-status")).toBe("missing");
    mount.unmount();
  } finally {
    for (const key of globals) {
      if (previous[key]) Object.defineProperty(globalThis, key, previous[key]);
      else Reflect.deleteProperty(globalThis, key);
    }
    await window.happyDOM.close();
  }
});

test("DeltaBar keeps its public parts contract and accessible structure", () => {
  expect(DeltaBar.meta).toEqual({
    name: "delta-bar",
    parts: ["root", "track", "fill", "value"],
  });
  const output = html(<DeltaBar value={25} maxAbs={100} aria-label="Revenue change" />);
  expect(output).toContain('role="group"');
  expect(output).toContain('aria-label="Revenue change"');
  expect(output).toContain('data-slot="delta-bar"');
  expect(output).toContain('aria-hidden="true" data-slot="delta-bar-track"');
  expect(output).toContain('<bdi data-slot="delta-bar-value">+25</bdi>');
});

test("deltaBarStyles switches between stacked and fixed-value inline layout without caption footnote styling", () => {
  const css = deltaBarStyles.text;
  expect(css).toContain("container-type: inline-size;");
  expect(css).toContain("contain-intrinsic-inline-size:");
  expect(css).toContain("grid-template-columns: minmax(0, 1fr);");
  expect(css).toMatch(
    /@container \(min-width: [\d.]+rem\)\s*\{[^}]*grid-template-columns: minmax\(0, 1fr\) [\d.]+rem;[^}]*align-items: center;/s,
  );
  expect(css).toContain("color: var(--ui-ink-primary);");
  expect(css).toContain("var(--ui-type-body)");
  expect(css).not.toContain("var(--ui-type-caption)");
  expect(css).toContain("text-align: end;");
  expect(css).toContain("overflow-wrap: anywhere;");
  expect(css).toContain("font-variant-numeric: tabular-nums;");
  expect(css).toContain("inset-inline-start: 50%;");
  expect(css).toContain("inset-inline-end: 50%;");
  expect(css).toMatch(/\[data-delta-status="missing"\][^}]*content: none;/s);
  expect(css).toMatch(
    /:is\(\[data-delta-status="missing"\], \[data-delta-status="invalid"\]\)[^}]*color: var\(--ui-ink-secondary\);/s,
  );
});

test("all seven themes cover every DeltaBar token, pass style audits, and maintain readable value contrast", () => {
  const referencedTokens = new Set(
    Array.from(deltaBarStyles.text.matchAll(/var\((--ui-[\w-]+)\)/g), (match) => match[1]!),
  );
  expect(referencedTokens.size).toBeGreaterThan(0);

  const contrastFailures: string[] = [];
  for (const [name, preset, values] of allThemes) {
    const theme = defineMeowtailTheme({ preset });
    expect(auditCSS(theme.cssText, standardAuditRules), name).toEqual([]);
    for (const token of referencedTokens) {
      expect(theme.cssText, `${name} defines ${token}`).toContain(`${token}:`);
    }
    for (const scheme of [0, 1] as const) {
      const raised = values.surface.raised[scheme];
      const primaryRatio = contrastRatio(values.ink.primary[scheme], raised);
      const secondaryRatio = contrastRatio(values.ink.secondary[scheme], raised);
      if (primaryRatio < 4.5) {
        contrastFailures.push(`${name} primary scheme=${scheme}: ${primaryRatio.toFixed(2)}`);
      }
      if (secondaryRatio < 4.5) {
        contrastFailures.push(`${name} secondary scheme=${scheme}: ${secondaryRatio.toFixed(2)}`);
      }
    }
  }
  expect(contrastFailures).toEqual([]);
});
