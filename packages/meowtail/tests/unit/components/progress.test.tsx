import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { Progress } from "../../../src";
import { createMeowtail } from "../../../src/registry";
import { progressStyles } from "../../../src/theme/components/progress.styles";

function html(view: unknown) {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  return createWebRenderer(runtime).renderToHtml(view as never);
}

test("determinate progress uses native semantics and keeps the accessible name", () => {
  const output = html(<Progress aria-label="Reviewed 2 of 5 files" value={2} max={5} />);
  expect(output).toContain("<progress");
  expect(output).toContain('value="2"');
  expect(output).toContain('max="5"');
  expect(output).toContain('aria-label="Reviewed 2 of 5 files"');
  expect(output).toContain('data-slot="progress"');
  expect(output).toContain('data-slot="progress-bar"');
});

test("omitting value leaves an indeterminate native progress", () => {
  const output = html(<Progress aria-label="Connecting" />);
  expect(output).toContain("<progress");
  expect(output).toContain('aria-label="Connecting"');
  expect(output).not.toContain(" value=");
});

test("progress values accept signals", () => {
  const value = signal(1);
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const app = createWebRenderer(runtime);
  const view = <Progress aria-label="Copying" value={value} max={4} />;
  expect(app.renderToHtml(view)).toContain('value="1"');
  value.value = 3;
  expect(app.renderToHtml(view)).toContain('value="3"');
});

test("non-finite values become indeterminate and out-of-range or invalid max stay aligned", () => {
  for (const invalid of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    const output = html(<Progress aria-label="Syncing" value={invalid} max={100} />);
    expect(output).not.toContain(" value=");
    expect(output).toContain('max="100"');
    expect(output).toContain("--progress-share: 0");
  }

  const below = html(<Progress aria-label="Low" value={-5} max={100} />);
  expect(below).toContain('value="0"');
  expect(below).toContain('max="100"');
  expect(below).toContain("--progress-share: 0");

  const above = html(<Progress aria-label="High" value={150} max={100} />);
  expect(above).toContain('value="100"');
  expect(above).toContain('max="100"');
  expect(above).toContain("--progress-share: 1");

  for (const invalidMax of [0, -10, Number.NaN, Number.POSITIVE_INFINITY]) {
    const output = html(<Progress aria-label="Quota" value={5} max={invalidMax} />);
    expect(output).toContain('value="0"');
    expect(output).toContain('max="1"');
    expect(output).toContain("--progress-share: 0");
  }

  const bothInf = html(
    <Progress
      aria-label="Unknown"
      value={Number.POSITIVE_INFINITY}
      max={Number.POSITIVE_INFINITY}
    />,
  );
  expect(bothInf).not.toContain(" value=");
  expect(bothInf).toContain('max="1"');
  expect(bothInf).toContain("--progress-share: 0");

  const indeterminateBadMax = html(<Progress aria-label="Waiting" max={0} />);
  expect(indeterminateBadMax).not.toContain(" value=");
  expect(indeterminateBadMax).toContain('max="1"');
});

test("progress signals transition between determinate and indeterminate cleanly", () => {
  const value = signal<number | undefined>(2);
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const app = createWebRenderer(runtime);
  const view = <Progress aria-label="Uploading" value={value} max={4} />;
  expect(app.renderToHtml(view)).toContain('value="2"');
  expect(app.renderToHtml(view)).toContain("--progress-share: 0.5");
  value.value = Number.NaN;
  expect(app.renderToHtml(view)).not.toContain(" value=");
  expect(app.renderToHtml(view)).toContain("--progress-share: 0");
  value.value = 4;
  expect(app.renderToHtml(view)).toContain('value="4"');
  expect(app.renderToHtml(view)).toContain("--progress-share: 1");
});

test("progress styles guard indeterminate rings, preserve tones, shrink protection and reduced motion", () => {
  const css = progressStyles.text;
  expect(css).toContain("var(--progress-ink)");
  expect(css).toContain('not([data-option-progress-shape="ring"])');
  expect(css).toContain("ui-progress-ring-turn");
  expect(css).toContain("flex-shrink: 0");
  expect(css).toContain("pointer-events: none");
  expect(css).toContain("@media (prefers-reduced-motion: reduce)");
});
