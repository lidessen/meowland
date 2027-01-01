import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import {
  RadioGroup,
  RadioGroupLabel,
  RadioGroupItem,
  RadioGroupItemLabel,
  RadioGroupItemDescription,
  createRadioGroupController,
} from "../../../src/components/radio-group";
import { Field, FieldControl, FieldError } from "../../../src/components/field";
import {
  SegmentedControl,
  SegmentedControlItem,
  SegmentedControlLabel,
  SegmentedControlList,
  createSegmentedControlController,
} from "../../../src/components/segmented-control";
import { auditCSS } from "meowcss";
import { radioGroupStyles } from "../../../src/theme/components/radio-group.styles";
import {
  doodleUiTokenValues,
  irisUiTokenValues,
  journalUiTokenValues,
  meowUiTokenValues,
  ottrUiTokenValues,
  pineUiTokenValues,
  standardAuditRules,
  standardUiTokenValues,
  uiTokens,
  type UiTokenValues,
} from "../../../src/theme";
import { mountComponent } from "./mount";

test("radio group preserves native form semantics and wires composed item text in SSR", () => {
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <RadioGroup name="delivery" form="review-form" defaultValue="review" required>
      <RadioGroupLabel>Delivery</RadioGroupLabel>
      <RadioGroupItem value="draft" render={(props) => <div {...props} />}>
        <RadioGroupItemLabel id="draft-label">Draft</RadioGroupItemLabel>
        <RadioGroupItemDescription id="draft-description">Not published</RadioGroupItemDescription>
      </RadioGroupItem>
      <RadioGroupItem value="review">
        <RadioGroupItemLabel>Review</RadioGroupItemLabel>
      </RadioGroupItem>
      <RadioGroupItem value="locked" disabled>
        <RadioGroupItemLabel>Locked</RadioGroupItemLabel>
      </RadioGroupItem>
    </RadioGroup>,
  );
  expect(html).toContain('data-slot="radio-group"');
  expect(html).toContain('<legend data-slot="radio-group-label">Delivery</legend>');
  expect(html.match(/type="radio"/g)).toHaveLength(3);
  expect(html.match(/name="delivery"/g)).toHaveLength(3);
  expect(html).toContain('aria-labelledby="draft-label"');
  expect(html).toContain('aria-describedby="draft-description"');
  expect(html).toMatch(/value="review"[^>]*checked[^>]*required/);
  expect(html).toMatch(/value="locked"[^>]*disabled[^>]*required/);
});

test("controller reports acceptance, cancellation, disabled items and controlled ownership", async () => {
  const selected = signal<string | null>("draft");
  const disabled = signal(false);
  const controller = createRadioGroupController();
  const changes: string[] = [];
  const view = mountComponent(
    <RadioGroup
      value={selected}
      disabled={disabled}
      controller={controller}
      onValueChange={(value, details) => {
        changes.push(`${value}:${details.reason}:${details.source}`);
        if (value === "locked") details.cancel();
      }}
    >
      <RadioGroupLabel>Delivery</RadioGroupLabel>
      <RadioGroupItem value="draft">
        <RadioGroupItemLabel>Draft</RadioGroupItemLabel>
      </RadioGroupItem>
      <RadioGroupItem value="review">
        <RadioGroupItemLabel>Review</RadioGroupItemLabel>
      </RadioGroupItem>
      <RadioGroupItem value="locked">
        <RadioGroupItemLabel>Locked</RadioGroupItemLabel>
      </RadioGroupItem>
      <RadioGroupItem value="disabled" disabled>
        <RadioGroupItemLabel>Disabled</RadioGroupItemLabel>
      </RadioGroupItem>
    </RadioGroup>,
  );
  expect(controller.setValue("draft")).toBe(false);
  expect(controller.setValue("review")).toBe(true);
  expect(controller.getValue()).toBe("draft");
  expect(controller.setValue("locked")).toBe(false);
  expect(controller.setValue("disabled")).toBe(false);
  expect(changes).toEqual(["review:imperative:programmatic", "locked:imperative:programmatic"]);
  const draft = view.host.querySelector<HTMLInputElement>('input[value="draft"]')!;
  const review = view.host.querySelector<HTMLInputElement>('input[value="review"]')!;
  selected.value = "review";
  await Promise.resolve();
  expect(draft.checked).toBe(false);
  expect(review.checked).toBe(true);
  expect(draft.defaultChecked).toBe(true);
  expect(review.defaultChecked).toBe(false);
  disabled.value = true;
  expect(controller.setValue("draft")).toBe(false);
  view.unmount();
  expect(controller.setValue("review")).toBe(false);
});

test("a hidden legend names a disabled native fieldset", () => {
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <RadioGroup disabled>
      <RadioGroupLabel data-hidden="true">Select an option</RadioGroupLabel>
      <RadioGroupItem value="one">
        <RadioGroupItemLabel>One</RadioGroupItemLabel>
      </RadioGroupItem>
    </RadioGroup>,
  );
  expect(html).toContain('data-hidden="true" data-slot="radio-group-label"');
  expect(html).toMatch(/<fieldset[^>]*disabled/);
  expect(html).toMatch(/type="radio"[^>]*disabled/);
});

test("a late Field error marks the static radio fieldset", () => {
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <Field>
      <FieldControl>
        <RadioGroup>
          <RadioGroupLabel>Mode</RadioGroupLabel>
          <RadioGroupItem value="one">One</RadioGroupItem>
        </RadioGroup>
      </FieldControl>
      <FieldError>Choose another mode.</FieldError>
    </Field>,
  );
  const root = html.match(/<fieldset\b[^>]*>/)?.[0];
  expect(root).toContain('aria-invalid="true"');
  expect(root).toMatch(/\sdata-invalid(?=\s|>)/);
});

test("native selection updates uncontrolled state and controlled callers retain ownership", async () => {
  for (const controlled of [false, true]) {
    const current = signal<string | null>("draft");
    const changes: string[] = [];
    const view = mountComponent(
      <RadioGroup
        value={controlled ? current : undefined}
        defaultValue="draft"
        onValueChange={(value) => changes.push(value ?? "none")}
      >
        <RadioGroupLabel>Delivery</RadioGroupLabel>
        <RadioGroupItem value="draft">
          <RadioGroupItemLabel>Draft</RadioGroupItemLabel>
        </RadioGroupItem>
        <RadioGroupItem value="review">
          <RadioGroupItemLabel>Review</RadioGroupItemLabel>
        </RadioGroupItem>
        <RadioGroupItem value="locked" disabled>
          <RadioGroupItemLabel>Locked</RadioGroupItemLabel>
        </RadioGroupItem>
      </RadioGroup>,
    );
    const review = view.host.querySelector<HTMLInputElement>('input[value="review"]')!;
    review.click();
    await Promise.resolve();
    expect(changes).toEqual(["review"]);
    expect(review.checked).toBe(!controlled);
    view.host.querySelector<HTMLInputElement>('input[value="locked"]')!.click();
    expect(changes).toEqual(["review"]);
    view.unmount();
  }
});

test("native form reset restores the uncontrolled default", async () => {
  const view = mountComponent(
    <form>
      <RadioGroup name="choice" defaultValue="one">
        <RadioGroupLabel>Mode</RadioGroupLabel>
        <RadioGroupItem value="one">
          <RadioGroupItemLabel>One</RadioGroupItemLabel>
        </RadioGroupItem>
        <RadioGroupItem value="two">
          <RadioGroupItemLabel>Two</RadioGroupItemLabel>
        </RadioGroupItem>
      </RadioGroup>
    </form>,
  );
  await Promise.resolve();
  const one = view.host.querySelector<HTMLInputElement>('input[value="one"]')!;
  const two = view.host.querySelector<HTMLInputElement>('input[value="two"]')!;
  two.click();
  await Promise.resolve();
  expect(two.checked).toBe(true);
  expect(one.defaultChecked).toBe(true);
  expect(two.defaultChecked).toBe(false);
  view.host.querySelector("form")!.reset();
  await new Promise((resolve) => setTimeout(resolve, 1));
  expect(one.checked).toBe(true);
  expect(two.checked).toBe(false);
  view.unmount();
});

test("a shadow form reset restores radio and segmented controllers", async () => {
  const radio = createRadioGroupController();
  const segmented = createSegmentedControlController();
  const carrier = mountComponent(<div />);
  const host = carrier.host.firstElementChild!;
  const shadow = host.attachShadow({ mode: "open" });
  const content = host.ownerDocument.createElement("div");
  shadow.append(content);
  const view = createWebRenderer(createRuntime()).render(
    <form>
      <RadioGroup name="mode" defaultValue="one" controller={radio}>
        <RadioGroupLabel>Mode</RadioGroupLabel>
        <RadioGroupItem value="one">One</RadioGroupItem>
        <RadioGroupItem value="two">Two</RadioGroupItem>
      </RadioGroup>
      <SegmentedControl name="density" defaultValue="one" controller={segmented}>
        <SegmentedControlLabel>Density</SegmentedControlLabel>
        <SegmentedControlList>
          <SegmentedControlItem value="one">One</SegmentedControlItem>
          <SegmentedControlItem value="two">Two</SegmentedControlItem>
        </SegmentedControlList>
      </SegmentedControl>
    </form>,
    content,
  );
  try {
    expect(radio.setValue("two")).toBe(true);
    expect(segmented.setValue("two")).toBe(true);
    await Promise.resolve();
    const form = content.querySelector("form")!;
    const values = () => {
      const data = new form.ownerDocument.defaultView!.FormData(form);
      return [data.get("mode"), data.get("density")];
    };
    expect(values()).toEqual(["two", "two"]);
    form.reset();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect([radio.getValue(), segmented.getValue()]).toEqual(["one", "one"]);
    expect(values()).toEqual(["one", "one"]);
  } finally {
    view.unmount();
    carrier.unmount();
  }
});

test("a later admitted selection supersedes the form reset", async () => {
  const controller = createRadioGroupController();
  const view = mountComponent(
    <form>
      <RadioGroup aria-label="Mode" defaultValue="one" controller={controller}>
        <RadioGroupItem value="one">One</RadioGroupItem>
        <RadioGroupItem value="two">Two</RadioGroupItem>
      </RadioGroup>
    </form>,
  );
  try {
    const form = view.host.querySelector("form")!;
    expect(controller.setValue("two")).toBe(true);
    form.reset();
    expect(controller.setValue(null)).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(controller.getValue()).toBeNull();
    expect(form.querySelector(":checked")).toBeNull();
  } finally {
    view.unmount();
  }
});

test("a group rendered before document insertion resets with its eventual form", async () => {
  const controller = createRadioGroupController();
  const carrier = mountComponent(<div />);
  const document = carrier.host.ownerDocument;
  const content = document.createElement("div");
  const form = document.createElement("form");
  const view = createWebRenderer(createRuntime()).render(
    <RadioGroup name="mode" aria-label="Mode" defaultValue="one" controller={controller}>
      <RadioGroupItem value="one">One</RadioGroupItem>
      <RadioGroupItem value="two">Two</RadioGroupItem>
    </RadioGroup>,
    content,
  );
  try {
    await Promise.resolve();
    form.append(content);
    carrier.host.append(form);
    expect(controller.setValue("two")).toBe(true);
    form.reset();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(controller.getValue()).toBe("one");
    expect(new document.defaultView!.FormData(form).get("mode")).toBe("one");
  } finally {
    view.unmount();
    carrier.unmount();
  }
});

test("a controlled group without a change callback refuses controller writes", () => {
  const controller = createRadioGroupController();
  const view = mountComponent(
    <RadioGroup aria-label="Mode" value="one" controller={controller}>
      <RadioGroupItem value="one">One</RadioGroupItem>
      <RadioGroupItem value="two">Two</RadioGroupItem>
    </RadioGroup>,
  );
  try {
    expect(controller.setValue("two")).toBe(false);
    expect(controller.setValue(null)).toBe(false);
    expect(controller.getValue()).toBe("one");
  } finally {
    view.unmount();
  }
});

test("arrow navigation uses the keyboard change path, fires native input/change once, and skips disabled radios", async () => {
  const events: string[] = [];
  const formEvents: string[] = [];
  const seenKeyEvents: Array<Event | undefined> = [];
  let submits = 0;
  const view = mountComponent(
    <form>
      <RadioGroup
        name="mode"
        defaultValue="one"
        onValueChange={(value, details) => {
          events.push(`${value}:${details.reason}:${details.source}`);
          seenKeyEvents.push(details.event);
        }}
      >
        <RadioGroupLabel>Mode</RadioGroupLabel>
        <RadioGroupItem value="one">
          <RadioGroupItemLabel>One</RadioGroupItemLabel>
        </RadioGroupItem>
        <RadioGroupItem value="disabled" disabled>
          <RadioGroupItemLabel>Disabled</RadioGroupItemLabel>
        </RadioGroupItem>
        <RadioGroupItem value="two">
          <RadioGroupItemLabel>Two</RadioGroupItemLabel>
        </RadioGroupItem>
        <RadioGroupItem value="three">
          <RadioGroupItemLabel>Three</RadioGroupItemLabel>
        </RadioGroupItem>
      </RadioGroup>
    </form>,
  );
  const form = view.host.querySelector("form")!;
  for (const type of ["input", "change"] as const) {
    form.addEventListener(type, (event) => {
      const target = event.target as HTMLInputElement;
      formEvents.push(
        `${type}:${target.value}:checked=${target.checked}:active=${target.ownerDocument.activeElement === target}`,
      );
    });
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    submits++;
  });
  const one = view.host.querySelector<HTMLInputElement>('input[value="one"]')!;
  const two = view.host.querySelector<HTMLInputElement>('input[value="two"]')!;
  one.focus();
  const win = one.ownerDocument.defaultView!;
  const keyEvent = new win.KeyboardEvent("keydown", {
    key: "ArrowRight",
    bubbles: true,
    cancelable: true,
  });
  one.dispatchEvent(keyEvent);
  await Promise.resolve();
  expect(two.checked).toBe(true);
  expect(one.checked).toBe(false);
  expect(one.ownerDocument.activeElement).toBe(two);
  expect(events).toEqual(["two:arrow-key:keyboard"]);
  expect(seenKeyEvents).toEqual([keyEvent]);
  expect(formEvents).toEqual([
    "input:two:checked=true:active=true",
    "change:two:checked=true:active=true",
  ]);
  expect(submits).toBe(0);
  expect(new win.FormData(form).get("mode")).toBe("two");
  form.reset();
  await new Promise((resolve) => setTimeout(resolve, 1));
  expect(one.checked).toBe(true);
  expect(two.checked).toBe(false);
  view.unmount();
});

test("arrow navigation respects controlled cancellation, silent rejection, and read-only without native events", async () => {
  const formEvents: string[] = [];
  const changes: string[] = [];
  const selected = signal<string | null>("draft");
  const readOnly = signal(false);
  const mode = signal<"accept" | "cancel" | "silent">("cancel");
  const view = mountComponent(
    <form>
      <RadioGroup
        name="delivery"
        value={selected}
        readOnly={readOnly}
        onValueChange={(value, details) => {
          changes.push(`${value}:${details.reason}:${details.source}`);
          if (mode.value === "cancel") details.cancel();
          else if (mode.value === "accept") selected.value = value;
        }}
      >
        <RadioGroupLabel>Delivery</RadioGroupLabel>
        <RadioGroupItem value="draft">
          <RadioGroupItemLabel>Draft</RadioGroupItemLabel>
        </RadioGroupItem>
        <RadioGroupItem value="review">
          <RadioGroupItemLabel>Review</RadioGroupItemLabel>
        </RadioGroupItem>
      </RadioGroup>
    </form>,
  );
  const form = view.host.querySelector("form")!;
  for (const type of ["input", "change"] as const) {
    form.addEventListener(type, (event) => {
      formEvents.push(`${type}:${(event.target as HTMLInputElement).value}`);
    });
  }
  const draft = view.host.querySelector<HTMLInputElement>('input[value="draft"]')!;
  const review = view.host.querySelector<HTMLInputElement>('input[value="review"]')!;
  const win = draft.ownerDocument.defaultView!;
  const pressArrow = (target: HTMLInputElement, key: string) =>
    target.dispatchEvent(
      new win.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
    );

  draft.focus();
  pressArrow(draft, "ArrowRight");
  await Promise.resolve();
  expect(draft.checked).toBe(true);
  expect(review.checked).toBe(false);
  expect(draft.ownerDocument.activeElement).toBe(draft);
  expect(changes).toEqual(["review:arrow-key:keyboard"]);
  expect(formEvents).toEqual([]);

  mode.value = "silent";
  pressArrow(draft, "ArrowRight");
  await Promise.resolve();
  expect(draft.checked).toBe(true);
  expect(review.checked).toBe(false);
  expect(draft.ownerDocument.activeElement).toBe(draft);
  expect(changes).toEqual(["review:arrow-key:keyboard", "review:arrow-key:keyboard"]);
  expect(formEvents).toEqual([]);

  mode.value = "accept";
  readOnly.value = true;
  await Promise.resolve();
  pressArrow(draft, "ArrowRight");
  await Promise.resolve();
  expect(draft.checked).toBe(true);
  expect(draft.ownerDocument.activeElement).toBe(draft);
  expect(changes).toHaveLength(2);
  expect(formEvents).toEqual([]);

  readOnly.value = false;
  await Promise.resolve();
  pressArrow(draft, "ArrowRight");
  await Promise.resolve();
  expect(review.checked).toBe(true);
  expect(draft.checked).toBe(false);
  expect(draft.ownerDocument.activeElement).toBe(review);
  expect(changes).toHaveLength(3);
  expect(formEvents).toEqual(["input:review", "change:review"]);
  view.unmount();
});

test("controlled radio group without onValueChange ignores arrow keys with no native events", async () => {
  const formEvents: string[] = [];
  const view = mountComponent(
    <form>
      <RadioGroup value="one">
        <RadioGroupLabel>Mode</RadioGroupLabel>
        <RadioGroupItem value="one">
          <RadioGroupItemLabel>One</RadioGroupItemLabel>
        </RadioGroupItem>
        <RadioGroupItem value="two">
          <RadioGroupItemLabel>Two</RadioGroupItemLabel>
        </RadioGroupItem>
      </RadioGroup>
    </form>,
  );
  const form = view.host.querySelector("form")!;
  for (const type of ["input", "change"] as const) {
    form.addEventListener(type, () => formEvents.push(type));
  }
  const one = view.host.querySelector<HTMLInputElement>('input[value="one"]')!;
  const two = view.host.querySelector<HTMLInputElement>('input[value="two"]')!;
  one.focus();
  const win = one.ownerDocument.defaultView!;
  one.dispatchEvent(
    new win.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }),
  );
  await Promise.resolve();
  expect(one.checked).toBe(true);
  expect(two.checked).toBe(false);
  expect(one.ownerDocument.activeElement).toBe(one);
  expect(formEvents).toEqual([]);
  view.unmount();
});

test("sole enabled radio fires native events on arrow only when transitioning from unchecked", async () => {
  const formEvents: string[] = [];
  const changes: string[] = [];
  const view = mountComponent(
    <form>
      <RadioGroup
        defaultValue={null}
        onValueChange={(value, details) =>
          changes.push(`${value}:${details.reason}:${details.source}`)
        }
      >
        <RadioGroupLabel>Single</RadioGroupLabel>
        <RadioGroupItem value="only">
          <RadioGroupItemLabel>Only</RadioGroupItemLabel>
        </RadioGroupItem>
      </RadioGroup>
    </form>,
  );
  const form = view.host.querySelector("form")!;
  for (const type of ["input", "change"] as const) {
    form.addEventListener(type, (event) => {
      formEvents.push(`${type}:${(event.target as HTMLInputElement).value}`);
    });
  }
  const only = view.host.querySelector<HTMLInputElement>('input[value="only"]')!;
  const win = only.ownerDocument.defaultView!;
  only.focus();
  only.dispatchEvent(
    new win.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }),
  );
  await Promise.resolve();
  expect(only.checked).toBe(true);
  expect(changes).toEqual(["only:arrow-key:keyboard"]);
  expect(formEvents).toEqual(["input:only", "change:only"]);

  only.dispatchEvent(
    new win.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }),
  );
  await Promise.resolve();
  expect(only.checked).toBe(true);
  expect(changes).toEqual(["only:arrow-key:keyboard"]);
  expect(formEvents).toEqual(["input:only", "change:only"]);
  view.unmount();
});

test("disabled radio group ignores arrow keys without firing native events", async () => {
  const formEvents: string[] = [];
  const changes: string[] = [];
  const view = mountComponent(
    <form>
      <RadioGroup
        defaultValue="one"
        disabled
        onValueChange={(value) => changes.push(value ?? "none")}
      >
        <RadioGroupLabel>Mode</RadioGroupLabel>
        <RadioGroupItem value="one">
          <RadioGroupItemLabel>One</RadioGroupItemLabel>
        </RadioGroupItem>
        <RadioGroupItem value="two">
          <RadioGroupItemLabel>Two</RadioGroupItemLabel>
        </RadioGroupItem>
      </RadioGroup>
    </form>,
  );
  const form = view.host.querySelector("form")!;
  for (const type of ["input", "change"] as const) {
    form.addEventListener(type, () => formEvents.push(type));
  }
  const one = view.host.querySelector<HTMLInputElement>('input[value="one"]')!;
  const win = one.ownerDocument.defaultView!;
  one.dispatchEvent(
    new win.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }),
  );
  await Promise.resolve();
  expect(one.checked).toBe(true);
  expect(changes).toEqual([]);
  expect(formEvents).toEqual([]);
  view.unmount();
});

test("space activation keeps the keyboard source until its native click", async () => {
  const changes: string[] = [];
  const view = mountComponent(
    <RadioGroup onValueChange={(value, details) => changes.push(`${value}:${details.source}`)}>
      <RadioGroupLabel>Mode</RadioGroupLabel>
      <RadioGroupItem value="one">
        <RadioGroupItemLabel>One</RadioGroupItemLabel>
      </RadioGroupItem>
    </RadioGroup>,
  );
  const input = view.host.querySelector<HTMLInputElement>("input")!;
  const win = input.ownerDocument.defaultView!;
  input.dispatchEvent(new win.KeyboardEvent("keydown", { key: " ", bubbles: true }));
  await Promise.resolve();
  input.dispatchEvent(new win.KeyboardEvent("keyup", { key: " ", bubbles: true }));
  await Promise.resolve();
  input.click();
  expect(changes).toEqual(["one:keyboard"]);
  view.unmount();
});

test("radio group paints a 14px ring and 6px knockout dot inside the 16px grid cell with theme contrast", () => {
  const css = radioGroupStyles.text;
  const compact = css.replace(/\s+/g, " ");
  expect(auditCSS(radioGroupStyles, standardAuditRules)).toEqual([]);
  // Native radio paint is hidden so browsers do not render gray unchecked fills or harsh white rings.
  expect(css).not.toContain("accent-color");
  expect(css).toContain("opacity: 0;");
  // Match Checkbox/Switch first-line box instead of hardcoded 4px margin against varying line.reading heights.
  expect(css).toContain(`calc((${uiTokens.type.line.bodyCompact} - 16px) / 2)`);
  expect(css).toContain(`calc((${uiTokens.type.line.bodyCompact} - 14px) / 2)`);
  expect(css).toContain(`calc((${uiTokens.type.line.bodyCompact} - 6px) / 2)`);
  expect(css).not.toContain("margin: 4px 0 0");
  expect(css).toContain(`line-height: ${uiTokens.type.line.bodyCompact}`);
  // Stack hidden input and pseudo-element indicator in cell (1, 1), anchored to the first line.
  expect(css).toContain("grid-row: 1;");
  expect(css).toContain("grid-column: 1;");
  expect(css).toContain("grid-column: 2;");
  expect(css).toContain("justify-self: center;");
  expect(css).toContain("align-self: start;");
  expect(css).toContain("box-sizing: border-box;");
  expect(css).toContain("width: 16px;");
  expect(css).toContain("height: 16px;");
  expect(css).toContain("width: 14px;");
  expect(css).toContain("height: 14px;");
  expect(css).toContain("width: 6px;");
  expect(css).toContain("height: 6px;");
  expect(css).toContain("border-radius: 50%;");
  expect(css).toContain("corner-shape: round;");
  expect(compact).toContain(
    `border: ${uiTokens.line.width} solid color-mix(in srgb, ${uiTokens.ink.primary} 45%, transparent);`,
  );
  expect(css).toContain("background-color: transparent;");
  expect(css).toContain(`border-color: ${uiTokens.accent.base};`);
  expect(css).toContain(`background-color: ${uiTokens.accent.base};`);
  expect(css).toContain(`background-color: ${uiTokens.surface.knockout};`);
  // Keep full-row selected styling, cursor consistency, RTL-safe inline padding, and pointer-modality focus ring.
  expect(css).toContain(`border-color: ${uiTokens.accent.line};`);
  expect(css).toContain(`background: ${uiTokens.accent.selected};`);
  expect(css).toContain("cursor: inherit");
  expect(css).toContain("padding-inline: 8px 12px");
  expect(css).toContain('[data-meowtail-focus-modality="pointer"]');
  expect(css).toContain("z-index: 1");
  // The row focus outline sits inside the row edge so it does not intrude on the next option.
  expect(compact).toContain(
    `:has(input:focus-visible)) { z-index: 1; outline:2px solid ${uiTokens.state.focus};outline-offset:-2px; }`,
  );
  // Scope hover feedback (without double-tinting the unchecked circle interior), dim disabled chrome, and keep checked+disabled distinct.
  expect(css).toContain("@media (hover: hover)");
  expect(compact).toContain(`color-mix(in srgb, ${uiTokens.ink.primary} 55%, transparent);`);
  expect(compact).toContain(
    `border-color: color-mix(in srgb, ${uiTokens.accent.base} 85%, ${uiTokens.surface.canvas});`,
  );
  expect(compact).toMatch(/input:disabled[\s\S]*::before\s*\{[^}]*opacity:\s*0\.55;/);
  expect(css).toMatch(/input:checked:disabled[\s\S]*surface-fill/);
  expect(css).toMatch(/input:disabled[\s\S]*radio-group-item-description[\s\S]*ink-tertiary/);
  // Honor coarse-pointer target height, reduced motion on row and indicator, and forced colors native fallback.
  expect(css).toContain("@media (pointer: coarse)");
  expect(css).toContain(`min-height: ${uiTokens.control.large}`);
  expect(css).toMatch(
    /@media \(prefers-reduced-motion: reduce\)[\s\S]*::before[\s\S]*::after[\s\S]*transition: none;/,
  );
  expect(css).toMatch(
    /@media \(forced-colors: active\)[\s\S]*content: none;[\s\S]*opacity: 1;[\s\S]*border-color: Highlight;[\s\S]*color: GrayText;/,
  );
  // Under forced colors, keep the native input ring as a fallback but drop it while the row paints focus.
  const forcedColors = compact.slice(compact.indexOf("@media (forced-colors: active)"));
  expect(forcedColors).toContain("outline: revert; outline-offset: revert;");
  expect(forcedColors).toContain(
    `:not(:where([data-meowtail-focus-modality="pointer"] *)):has(input:focus-visible)) > input:focus-visible { outline: none; outline-offset: 0; }`,
  );

  const parseColor = (value: string): [number, number, number, number] => {
    const clean = value.trim();
    if (clean.startsWith("#")) {
      const hex = clean.slice(1);
      const full =
        hex.length === 3
          ? hex
              .split("")
              .map((char) => char + char)
              .join("")
          : hex;
      return [
        parseInt(full.slice(0, 2), 16),
        parseInt(full.slice(2, 4), 16),
        parseInt(full.slice(4, 6), 16),
        1,
      ];
    }
    const rgb = clean.match(/rgb\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+)(%)?)?\s*\)/);
    if (!rgb) throw new Error(`Unsupported color token: ${clean}`);
    return [
      Number(rgb[1]),
      Number(rgb[2]),
      Number(rgb[3]),
      rgb[4] === undefined ? 1 : rgb[5] ? Number(rgb[4]) / 100 : Number(rgb[4]),
    ];
  };
  const over = (
    fg: [number, number, number, number],
    bg: [number, number, number, number],
  ): [number, number, number, number] => [
    fg[0] * fg[3] + bg[0] * (1 - fg[3]),
    fg[1] * fg[3] + bg[1] * (1 - fg[3]),
    fg[2] * fg[3] + bg[2] * (1 - fg[3]),
    1,
  ];
  const luminance = (rgb: [number, number, number, number]) => {
    const channel = (value: number) => {
      const s = value / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2]);
  };
  const contrast = (a: [number, number, number, number], b: [number, number, number, number]) => {
    const l1 = luminance(a);
    const l2 = luminance(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  const pick = (value: string | readonly [string, string], index: number) =>
    typeof value === "string" ? value : value[index]!;
  const themes: Record<string, UiTokenValues> = {
    standard: standardUiTokenValues,
    journal: journalUiTokenValues,
    meow: meowUiTokenValues,
    ottr: ottrUiTokenValues,
    doodle: doodleUiTokenValues,
    pine: pineUiTokenValues,
    iris: irisUiTokenValues,
  };
  for (const [name, tokens] of Object.entries(themes)) {
    for (const index of [0, 1]) {
      const raised = parseColor(pick(tokens.surface.raised, index));
      const fill = parseColor(pick(tokens.surface.fill, index));
      const knockout = parseColor(pick(tokens.surface.knockout, index));
      const inkTertiary = parseColor(pick(tokens.ink.tertiary, index));
      const accent = over(parseColor(pick(tokens.accent.base, index)), raised);
      const selectedRow = over(parseColor(pick(tokens.accent.selected, index)), raised);
      expect(
        contrast(knockout, accent),
        `${name} scheme ${index} radio dot on checked fill`,
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrast(accent, raised),
        `${name} scheme ${index} checked radio on raised`,
      ).toBeGreaterThanOrEqual(3);
      expect(
        contrast(accent, selectedRow),
        `${name} scheme ${index} checked radio on selected row`,
      ).toBeGreaterThanOrEqual(3);
      expect(
        contrast(inkTertiary, raised),
        `${name} scheme ${index} disabled label on raised`,
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrast(inkTertiary, fill),
        `${name} scheme ${index} disabled label on fill`,
      ).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test("custom non-label wrapper forwards non-interactive clicks once with focus and original event source", async () => {
  const changes: string[] = [];
  const seenEvents: Array<Event | undefined> = [];
  const formEvents: string[] = [];
  const reviewWrapperClicks: number[] = [];
  const view = mountComponent(
    <form>
      <RadioGroup
        name="delivery"
        defaultValue="draft"
        onValueChange={(value, details) => {
          changes.push(`${value}:${details.reason}:${details.source}`);
          seenEvents.push(details.event);
        }}
      >
        <RadioGroupLabel>Delivery</RadioGroupLabel>
        <RadioGroupItem value="draft">
          <RadioGroupItemLabel>Draft</RadioGroupItemLabel>
        </RadioGroupItem>
        <RadioGroupItem
          value="review"
          onClick={() => reviewWrapperClicks.push(1)}
          render={(props) => <div {...props} />}
        >
          <RadioGroupItemLabel>Review</RadioGroupItemLabel>
          <RadioGroupItemDescription>Send for review</RadioGroupItemDescription>
        </RadioGroupItem>
        <RadioGroupItem value="archive" render={(props) => <div {...props} />}>
          <RadioGroupItemLabel>Archive</RadioGroupItemLabel>
          <RadioGroupItemDescription>Move to archive</RadioGroupItemDescription>
        </RadioGroupItem>
      </RadioGroup>
    </form>,
  );
  try {
    const form = view.host.querySelector("form")!;
    for (const type of ["input", "change"] as const) {
      form.addEventListener(type, (event) => {
        const target = event.target as HTMLInputElement;
        formEvents.push(
          `${type}:${target.value}:checked=${target.checked}:active=${target.ownerDocument.activeElement === target}`,
        );
      });
    }
    const win = form.ownerDocument.defaultView!;
    const dispatchPrimaryClick = (element: Element) => {
      const event = new win.MouseEvent("click", {
        bubbles: true,
        cancelable: true,
        button: 0,
        detail: 1,
      });
      element.dispatchEvent(event);
      return event;
    };

    const reviewInput = view.host.querySelector<HTMLInputElement>('input[value="review"]')!;
    const archiveInput = view.host.querySelector<HTMLInputElement>('input[value="archive"]')!;
    const draftInput = view.host.querySelector<HTMLInputElement>('input[value="draft"]')!;
    const reviewLabel = view.host.querySelectorAll('[data-slot="radio-group-item-label"]')[1]!;
    const archiveDescription = view.host.querySelectorAll(
      '[data-slot="radio-group-item-description"]',
    )[1]!;

    const labelClick = dispatchPrimaryClick(reviewLabel);
    await Promise.resolve();
    expect(reviewInput.checked).toBe(true);
    expect(draftInput.checked).toBe(false);
    expect(form.ownerDocument.activeElement).toBe(reviewInput);
    expect(changes).toEqual(["review:item-press:mouse"]);
    expect(seenEvents).toEqual([labelClick]);
    expect(formEvents).toEqual([
      "input:review:checked=true:active=true",
      "change:review:checked=true:active=true",
    ]);
    expect(reviewWrapperClicks).toHaveLength(1);

    const descriptionClick = dispatchPrimaryClick(archiveDescription);
    await Promise.resolve();
    expect(archiveInput.checked).toBe(true);
    expect(reviewInput.checked).toBe(false);
    expect(form.ownerDocument.activeElement).toBe(archiveInput);
    expect(changes).toEqual(["review:item-press:mouse", "archive:item-press:mouse"]);
    expect(seenEvents).toEqual([labelClick, descriptionClick]);
    expect(formEvents).toEqual([
      "input:review:checked=true:active=true",
      "change:review:checked=true:active=true",
      "input:archive:checked=true:active=true",
      "change:archive:checked=true:active=true",
    ]);

    // Direct input click on a custom wrapper should not double-trigger wrapper forwarding.
    const inputClicks: number[] = [];
    reviewInput.addEventListener("click", () => inputClicks.push(1));
    dispatchPrimaryClick(reviewInput);
    await Promise.resolve();
    expect(reviewInput.checked).toBe(true);
    expect(inputClicks).toHaveLength(1);
    expect(reviewWrapperClicks).toHaveLength(2);
    expect(changes).toEqual([
      "review:item-press:mouse",
      "archive:item-press:mouse",
      "review:item-press:mouse",
    ]);

    // Default <label> wrapper does not run synthetic forwarding.
    const draftLabel = view.host.querySelectorAll('[data-slot="radio-group-item-label"]')[0]!;
    const draftInputClicks: number[] = [];
    draftInput.addEventListener("click", () => draftInputClicks.push(1));
    dispatchPrimaryClick(draftLabel);
    await Promise.resolve();
    expect(draftInputClicks.length).toBeLessThanOrEqual(1);
    expect(changes.length).toBeLessThanOrEqual(4);
  } finally {
    view.unmount();
  }
});

test("custom non-label wrapper ignores interactive descendants, non-primary clicks, prevented events, and text selection", async () => {
  const changes: string[] = [];
  const formEvents: string[] = [];
  const descendantClicks: string[] = [];
  const pointerDowns: number[] = [];
  const preventNextWrapperClick = signal(false);
  const view = mountComponent(
    <form>
      <p id="outside-text">Unrelated selectable text</p>
      <RadioGroup
        name="delivery"
        defaultValue="draft"
        onValueChange={(value) => changes.push(value ?? "none")}
      >
        <RadioGroupLabel>Delivery</RadioGroupLabel>
        <RadioGroupItem value="draft">
          <RadioGroupItemLabel>Draft</RadioGroupItemLabel>
        </RadioGroupItem>
        <RadioGroupItem
          value="review"
          onPointerDown={() => pointerDowns.push(1)}
          onClick={(event: MouseEvent) => {
            if (preventNextWrapperClick.value) event.preventDefault();
          }}
          render={(props) => <div {...props} />}
        >
          <RadioGroupItemLabel>Review</RadioGroupItemLabel>
          <RadioGroupItemDescription>
            Send for review{" "}
            <a
              href="#docs"
              data-test="link"
              onClick={(event: MouseEvent) => {
                event.preventDefault();
                descendantClicks.push("link");
              }}
            >
              Docs
            </a>{" "}
            <button type="button" data-test="button" onClick={() => descendantClicks.push("btn")}>
              <span data-test="button-inner">Details</span>
            </button>{" "}
            <input type="text" data-test="input" aria-label="Note" />{" "}
            <textarea data-test="textarea" aria-label="Comment" />{" "}
            <select data-test="select" aria-label="Priority">
              <option value="high">High</option>
            </select>{" "}
            <span contentEditable="true" data-test="editable">
              <span data-test="editable-inner">Editable note</span>
            </span>{" "}
            <label data-test="nested-label">Nested label</label>{" "}
            <span role="button" data-test="role-button">
              Action
            </span>{" "}
            <details>
              <summary data-test="summary">More</summary>
            </details>
          </RadioGroupItemDescription>
        </RadioGroupItem>
      </RadioGroup>
    </form>,
  );
  try {
    const form = view.host.querySelector("form")!;
    for (const type of ["input", "change"] as const) {
      form.addEventListener(type, () => formEvents.push(type));
    }
    const win = form.ownerDocument.defaultView!;
    const draftInput = view.host.querySelector<HTMLInputElement>('input[value="draft"]')!;
    const reviewInput = view.host.querySelector<HTMLInputElement>('input[value="review"]')!;
    const reviewLabel = view.host.querySelectorAll('[data-slot="radio-group-item-label"]')[1]!;
    const click = (target: Element, button = 0) =>
      target.dispatchEvent(
        new win.MouseEvent("click", { bubbles: true, cancelable: true, button, detail: 1 }),
      );

    for (const selector of [
      '[data-test="link"]',
      '[data-test="button"]',
      '[data-test="button-inner"]',
      '[data-test="input"]',
      '[data-test="textarea"]',
      '[data-test="select"]',
      '[data-test="editable"]',
      '[data-test="editable-inner"]',
      '[data-test="nested-label"]',
      '[data-test="role-button"]',
      '[data-test="summary"]',
    ]) {
      click(view.host.querySelector(selector)!);
      await Promise.resolve();
      expect(draftInput.checked).toBe(true);
      expect(reviewInput.checked).toBe(false);
    }
    expect(descendantClicks).toEqual(["link", "btn", "btn"]);
    expect(changes).toEqual([]);
    expect(formEvents).toEqual([]);

    // Non-primary button clicks must not select.
    click(reviewLabel, 2);
    click(reviewLabel, 1);
    await Promise.resolve();
    expect(draftInput.checked).toBe(true);
    expect(changes).toEqual([]);

    // Preserved onPointerDown handler and defaultPrevented cancellation.
    reviewLabel.dispatchEvent(new win.Event("pointerdown", { bubbles: true }));
    expect(pointerDowns).toHaveLength(1);
    preventNextWrapperClick.value = true;
    click(reviewLabel);
    await Promise.resolve();
    expect(draftInput.checked).toBe(true);
    expect(changes).toEqual([]);
    preventNextWrapperClick.value = false;

    // Non-collapsed text selection inside the wrapper suppresses activation.
    const selection = win.getSelection?.();
    if (selection) {
      const insideRange = form.ownerDocument.createRange();
      insideRange.selectNodeContents(reviewLabel);
      selection.removeAllRanges();
      selection.addRange(insideRange);
      click(reviewLabel);
      await Promise.resolve();
      expect(draftInput.checked).toBe(true);
      expect(changes).toEqual([]);

      // Unrelated text selection outside the wrapper does not block activation.
      const outsideRange = form.ownerDocument.createRange();
      outsideRange.selectNodeContents(view.host.querySelector("#outside-text")!);
      selection.removeAllRanges();
      selection.addRange(outsideRange);
      click(reviewLabel);
      await Promise.resolve();
      expect(reviewInput.checked).toBe(true);
      expect(changes).toEqual(["review"]);
      selection.removeAllRanges();
    }
  } finally {
    view.unmount();
  }
});

test("custom non-label wrapper preserves disabled, readOnly, controlled mode, and outer label delegation", async () => {
  const changes: string[] = [];
  const formEvents: string[] = [];
  const selected = signal<string | null>("draft");
  const readOnly = signal(false);
  const mode = signal<"accept" | "cancel" | "silent">("cancel");
  const outerLabelInputClicks: number[] = [];
  const view = mountComponent(
    <form>
      <RadioGroup
        name="delivery"
        value={selected}
        readOnly={readOnly}
        onValueChange={(value, details) => {
          changes.push(`${value}:${details.reason}:${details.source}`);
          if (mode.value === "cancel") details.cancel();
          else if (mode.value === "accept") selected.value = value;
        }}
      >
        <RadioGroupLabel>Delivery</RadioGroupLabel>
        <RadioGroupItem value="draft" render={(props) => <div {...props} />}>
          <RadioGroupItemLabel>Draft</RadioGroupItemLabel>
        </RadioGroupItem>
        <RadioGroupItem value="review" render={(props) => <div {...props} />}>
          <RadioGroupItemLabel>Review</RadioGroupItemLabel>
        </RadioGroupItem>
        <RadioGroupItem value="locked" disabled render={(props) => <div {...props} />}>
          <RadioGroupItemLabel>Locked</RadioGroupItemLabel>
        </RadioGroupItem>
      </RadioGroup>
      <RadioGroup name="inactive" defaultValue="a" disabled aria-label="Inactive">
        <RadioGroupItem value="a" render={(props) => <div {...props} />}>
          <RadioGroupItemLabel>Alpha</RadioGroupItemLabel>
        </RadioGroupItem>
        <RadioGroupItem value="b" render={(props) => <div {...props} />}>
          <RadioGroupItemLabel>Beta</RadioGroupItemLabel>
        </RadioGroupItem>
      </RadioGroup>
      <RadioGroup name="wrapped" defaultValue="x" aria-label="Wrapped">
        <RadioGroupItem value="x">
          <RadioGroupItemLabel>X</RadioGroupItemLabel>
        </RadioGroupItem>
        <label>
          <RadioGroupItem value="y" render={(props) => <div {...props} />}>
            <RadioGroupItemLabel>Y</RadioGroupItemLabel>
          </RadioGroupItem>
        </label>
      </RadioGroup>
    </form>,
  );
  try {
    const form = view.host.querySelector("form")!;
    for (const type of ["input", "change"] as const) {
      form.addEventListener(type, (event) => {
        formEvents.push(`${type}:${(event.target as HTMLInputElement).value}`);
      });
    }
    const win = form.ownerDocument.defaultView!;
    const click = (target: Element) =>
      target.dispatchEvent(
        new win.MouseEvent("click", { bubbles: true, cancelable: true, button: 0, detail: 1 }),
      );
    const labelByText = (text: string) =>
      [...view.host.querySelectorAll('[data-slot="radio-group-item-label"]')].find(
        (el) => el.textContent === text,
      )!;
    const draftInput = view.host.querySelector<HTMLInputElement>('input[value="draft"]')!;
    const reviewInput = view.host.querySelector<HTMLInputElement>('input[value="review"]')!;
    const lockedInput = view.host.querySelector<HTMLInputElement>('input[value="locked"]')!;
    const betaInput = view.host.querySelector<HTMLInputElement>('input[value="b"]')!;
    const yInput = view.host.querySelector<HTMLInputElement>('input[value="y"]')!;
    yInput.addEventListener("click", () => outerLabelInputClicks.push(1));

    // Controlled cancel: input reconciles back while keeping focus.
    click(labelByText("Review"));
    await Promise.resolve();
    expect(draftInput.checked).toBe(true);
    expect(reviewInput.checked).toBe(false);
    expect(form.ownerDocument.activeElement).toBe(reviewInput);
    expect(changes).toEqual(["review:item-press:mouse"]);

    // Controlled silent rejection: input reconciles back.
    mode.value = "silent";
    click(labelByText("Review"));
    await Promise.resolve();
    expect(draftInput.checked).toBe(true);
    expect(reviewInput.checked).toBe(false);
    expect(changes).toEqual(["review:item-press:mouse", "review:item-press:mouse"]);

    // Controlled accept.
    mode.value = "accept";
    formEvents.length = 0;
    click(labelByText("Review"));
    await Promise.resolve();
    expect(reviewInput.checked).toBe(true);
    expect(draftInput.checked).toBe(false);
    expect(formEvents).toEqual(["input:review", "change:review"]);

    // Disabled item and disabled group do not focus or activate.
    formEvents.length = 0;
    click(labelByText("Locked"));
    click(labelByText("Beta"));
    await Promise.resolve();
    expect(lockedInput.checked).toBe(false);
    expect(betaInput.checked).toBe(false);
    expect(form.ownerDocument.activeElement).toBe(reviewInput);
    expect(changes).toHaveLength(3);
    expect(formEvents).toEqual([]);

    // Read-only focuses the radio without firing change or mutating selection.
    readOnly.value = true;
    await Promise.resolve();
    click(labelByText("Draft"));
    await Promise.resolve();
    expect(reviewInput.checked).toBe(true);
    expect(draftInput.checked).toBe(false);
    expect(form.ownerDocument.activeElement).toBe(draftInput);
    expect(changes).toHaveLength(3);
    expect(formEvents).toEqual([]);

    // Outer enclosing <label> leaves activation to native browser handling without synthetic double-click.
    click(labelByText("Y"));
    await Promise.resolve();
    expect(outerLabelInputClicks.length).toBeLessThanOrEqual(1);
  } finally {
    view.unmount();
  }
});
