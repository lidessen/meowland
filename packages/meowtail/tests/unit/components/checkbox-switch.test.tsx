import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import {
  Checkbox,
  CheckboxInput,
  CheckboxLabel,
  Switch,
  SwitchInput,
  SwitchLabel,
  SwitchTrack,
  SwitchThumb,
  Field,
  FieldLabel,
  FieldControl,
  FieldError,
  createCheckboxController,
  createSwitchController,
} from "../../../src";
import { createMeowtail } from "../../../src/registry";
import { auditCSS } from "meowcss";
import { checkboxSwitchStyles } from "../../../src/theme/components/checkbox-switch.styles";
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
import { createAgentBridge } from "../../../src/agent/bridge";
import { mountComponent } from "./mount";

test("native controls render labeled, submittable markup and mixed state", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const html = createWebRenderer(runtime).renderToHtml(
    <div>
      <Checkbox id="remember" name="remember" value="yes" defaultChecked="indeterminate" required>
        <CheckboxInput />
        <CheckboxLabel>Remember</CheckboxLabel>
      </Checkbox>
      <Switch id="notify" name="notify" disabled>
        <SwitchInput />
        <SwitchTrack>
          <SwitchThumb />
        </SwitchTrack>
        <SwitchLabel>Notifications</SwitchLabel>
      </Switch>
    </div>,
  );
  expect(html).toContain('name="remember"');
  expect(html).toContain('value="yes"');
  expect(html).toContain('aria-checked="mixed"');
  expect(html).toContain('<label for="remember"');
  expect(html).toContain('role="switch"');
  expect(html).toContain('aria-checked="false"');
  expect(html).toContain('<label for="notify"');
});

test("switch emits explicit aria-checked updates when toggled", async () => {
  const checked = signal(false);
  const view = mountComponent(
    <Switch
      checked={checked}
      onCheckedChange={(next) => {
        checked.value = next;
      }}
    >
      <SwitchInput />
      <SwitchTrack>
        <SwitchThumb />
      </SwitchTrack>
      <SwitchLabel>Auto-save</SwitchLabel>
    </Switch>,
  );
  try {
    const input = view.host.querySelector<HTMLInputElement>("input")!;
    expect(input.getAttribute("aria-checked")).toBe("false");
    input.click();
    await Promise.resolve();
    expect(input.checked).toBe(true);
    expect(input.getAttribute("aria-checked")).toBe("true");
    checked.value = false;
    await Promise.resolve();
    expect(input.getAttribute("aria-checked")).toBe("false");
  } finally {
    view.unmount();
  }
});

test("direct clicks on toggle root activate writable controls, preserve source, and ignore disabled/readonly", async () => {
  const sources: string[] = [];
  const disabled = signal(false);
  const readOnly = signal(false);
  const view = mountComponent(
    <div>
      <Checkbox
        disabled={disabled}
        readOnly={readOnly}
        onCheckedChange={(_next, details) => {
          sources.push(`checkbox:${details.reason}:${details.source}`);
        }}
      >
        <CheckboxInput aria-label="Row checkbox" />
      </Checkbox>
      <Switch
        disabled={disabled}
        readOnly={readOnly}
        onCheckedChange={(_next, details) => {
          sources.push(`switch:${details.reason}:${details.source}`);
        }}
      >
        <SwitchInput aria-label="Row switch" />
        <SwitchTrack>
          <SwitchThumb />
        </SwitchTrack>
        <SwitchLabel>
          Accept <a href="#terms">terms</a>
        </SwitchLabel>
      </Switch>
    </div>,
  );
  try {
    const checkboxRoot = view.host.querySelector<HTMLElement>('[data-slot="checkbox"]')!;
    const checkboxInput = checkboxRoot.querySelector<HTMLInputElement>("input")!;
    const switchRoot = view.host.querySelector<HTMLElement>('[data-slot="switch"]')!;
    const switchInput = switchRoot.querySelector<HTMLInputElement>("input")!;
    const link = switchRoot.querySelector<HTMLAnchorElement>("a")!;
    const MouseEvent = checkboxRoot.ownerDocument.defaultView!.MouseEvent;

    checkboxRoot.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }),
    );
    switchRoot.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }),
    );
    await Promise.resolve();
    expect(checkboxInput.checked).toBe(true);
    expect(switchInput.checked).toBe(true);
    expect(sources).toEqual(["checkbox:input-press:mouse", "switch:input-press:mouse"]);

    link.addEventListener("click", (event) => event.preventDefault());
    link.click();
    await Promise.resolve();
    expect(switchInput.checked).toBe(true);
    expect(sources).toHaveLength(2);

    readOnly.value = true;
    checkboxRoot.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }),
    );
    switchRoot.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }),
    );
    expect(checkboxInput.checked).toBe(true);
    expect(switchInput.checked).toBe(true);

    readOnly.value = false;
    disabled.value = true;
    checkboxRoot.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }),
    );
    switchRoot.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }),
    );
    expect(sources).toHaveLength(2);
  } finally {
    view.unmount();
  }
});

test("direct clicks on a toggle root inside an enclosing label do not double-toggle", async () => {
  const changes: string[] = [];
  const view = mountComponent(
    <div>
      <label class="implicit-checkbox-row">
        <Checkbox
          onCheckedChange={(next) => {
            changes.push(`implicit-checkbox:${next}`);
          }}
        >
          <CheckboxInput id="implicit-cb" />
        </Checkbox>
        <span>Implicit checkbox</span>
      </label>
      <label htmlFor="explicit-sw" class="explicit-switch-row">
        <Switch
          onCheckedChange={(next) => {
            changes.push(`explicit-switch:${next}`);
          }}
        >
          <SwitchInput id="explicit-sw" />
          <SwitchTrack>
            <SwitchThumb />
          </SwitchTrack>
        </Switch>
        <span>Explicit switch</span>
      </label>
      <label htmlFor="unrelated-target" class="unrelated-label-row">
        <Checkbox
          onCheckedChange={(next) => {
            changes.push(`unrelated-checkbox:${next}`);
          }}
        >
          <CheckboxInput id="own-cb" />
        </Checkbox>
        <input id="unrelated-target" type="text" />
      </label>
    </div>,
  );
  try {
    const implicitRoot = view.host.querySelector<HTMLElement>(
      '.implicit-checkbox-row [data-slot="checkbox"]',
    )!;
    const implicitInput = implicitRoot.querySelector<HTMLInputElement>("input")!;
    const explicitRoot = view.host.querySelector<HTMLElement>(
      '.explicit-switch-row [data-slot="switch"]',
    )!;
    const explicitInput = explicitRoot.querySelector<HTMLInputElement>("input")!;
    const unrelatedRoot = view.host.querySelector<HTMLElement>(
      '.unrelated-label-row [data-slot="checkbox"]',
    )!;
    const unrelatedInput = unrelatedRoot.querySelector<HTMLInputElement>("input")!;
    const MouseEvent = implicitRoot.ownerDocument.defaultView!.MouseEvent;

    // Clicking the root directly inside an enclosing label for the same input leaves activation
    // to the native label instead of calling input.click() a second time (no double-toggle).
    let syntheticCalls = 0;
    const origImplicitClick = implicitInput.click.bind(implicitInput);
    const origExplicitClick = explicitInput.click.bind(explicitInput);
    implicitInput.click = () => {
      syntheticCalls++;
      origImplicitClick();
    };
    explicitInput.click = () => {
      syntheticCalls++;
      origExplicitClick();
    };
    implicitRoot.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }),
    );
    explicitRoot.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }),
    );
    await Promise.resolve();
    expect(syntheticCalls).toBe(0);
    expect(changes).toEqual(["implicit-checkbox:true", "explicit-switch:true"]);
    expect(implicitInput.checked).toBe(true);
    expect(explicitInput.checked).toBe(true);

    // An enclosing label explicitly bound to a different control does not activate this toggle,
    // so direct root clicks still forward once.
    unrelatedRoot.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }),
    );
    await Promise.resolve();
    expect(unrelatedInput.checked).toBe(true);
    expect(changes).toEqual([
      "implicit-checkbox:true",
      "explicit-switch:true",
      "unrelated-checkbox:true",
    ]);
  } finally {
    view.unmount();
  }
});

test("checkbox and switch styles keep gap inside label, real switch border, and accessible disabled contrast across all themes", () => {
  const css = checkboxSwitchStyles.text;
  expect(auditCSS(checkboxSwitchStyles, standardAuditRules)).toEqual([]);
  // Visual gap lives inside the native label rather than an unclickable root column-gap.
  expect(css).not.toContain("column-gap: 8px");
  expect(css).toContain("padding-inline-start: 8px");
  expect(css).toContain("padding-inline-end: 8px");
  // Unchecked switch track carries a real border so press shadow and no-shadow modes preserve its edge.
  expect(css).toContain(`border: ${uiTokens.line.width} solid ${uiTokens.line.control}`);
  expect(css).toContain(`border-color: ${uiTokens.line.controlHover}`);
  expect(css).toContain(`padding: calc(2px - ${uiTokens.line.width})`);
  // Disabled labels stay at full opacity in ink.tertiary instead of halving the root opacity.
  expect(css).toContain(`color: ${uiTokens.ink.tertiary}`);
  expect(css).toContain("color: GrayText");
  expect(css).not.toMatch(/has\(input:disabled\)\s*\{[^}]*opacity:\s*0\.5/);

  const parse = (value: string) => {
    const clean = value.trim();
    const hex = clean.slice(1);
    const full =
      hex.length === 3
        ? hex
            .split("")
            .map((char) => char + char)
            .join("")
        : hex;
    return [0, 2, 4].map((index) => parseInt(full.slice(index, index + 2), 16)) as [
      number,
      number,
      number,
    ];
  };
  const luminance = (rgb: [number, number, number]) => {
    const channel = (value: number) => {
      const s = value / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2]);
  };
  const contrast = (a: string, b: string) => {
    const l1 = luminance(parse(a));
    const l2 = luminance(parse(b));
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
      const inkTertiary = pick(tokens.ink.tertiary, index);
      expect(
        contrast(inkTertiary, pick(tokens.surface.raised, index)),
        `${name} scheme ${index} disabled label on raised`,
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrast(inkTertiary, pick(tokens.surface.fill, index)),
        `${name} scheme ${index} disabled label on fill`,
      ).toBeGreaterThanOrEqual(4.5);
      const checkedFill = pick(tokens.accent.base, index);
      const mark = pick(tokens.surface.knockout, index);
      const ground = pick(tokens.surface.raised, index);
      expect(
        contrast(mark, checkedFill),
        `${name} scheme ${index} checkbox mark on checked fill`,
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrast(checkedFill, ground),
        `${name} scheme ${index} checked checkbox on raised`,
      ).toBeGreaterThanOrEqual(3);
    }
  }
});

test("checkbox paints a 14px theme-accented silhouette inside the 16px hit box with matching SVG glyphs", () => {
  const css = checkboxSwitchStyles.text;
  expect(auditCSS(checkboxSwitchStyles, standardAuditRules)).toEqual([]);
  expect(css).not.toContain("accent-color");
  // The input keeps its 16px layout box; the root paints the 14px silhouette in the same grid cell.
  expect(css).toContain(`inset-block-start: calc((${uiTokens.type.line.bodyCompact} - 14px) / 2);`);
  expect(css).toContain(`margin: calc((${uiTokens.type.line.bodyCompact} - 16px) / 2) 0;`);
  expect(css).toContain("width: 14px;");
  expect(css).toContain("height: 14px;");
  expect(css).toContain(`border-radius: ${uiTokens.radius.xs};`);
  expect(css.replace(/\s+/g, " ")).toContain(
    `border: ${uiTokens.line.width} solid color-mix(in srgb, ${uiTokens.ink.primary} 45%, transparent);`,
  );
  expect(css).toContain("background-color: transparent;");
  expect(css).toContain(`background-color: ${uiTokens.accent.base};`);
  expect(css).toContain(`background-color: ${uiTokens.surface.knockout};`);
  expect(css).toContain(`mask: ${uiTokens.glyph.check} center / 11px 11px no-repeat;`);
  const stroke = "stroke-width='3' stroke-linecap='round' stroke-linejoin='round'";
  expect(standardUiTokenValues.glyph.check).toContain(stroke);
  const dash = css.match(/mask: url\("data:image\/svg\+xml,[^"]*M6 12h12[^"]*"\).*?;/)?.[0] ?? "";
  expect(dash).toContain(stroke);
  expect(dash).toContain("center / 11px 11px no-repeat;");
  expect(css).not.toContain(`box-shadow: 0 0 0 3px ${uiTokens.state.hover};`);
  expect(css).toContain('[data-meowtail-focus-modality="pointer"]');
  expect(css).toMatch(/outline: 2px solid var\(--ui-state-focus\);\s*outline-offset: -1px;/);
  expect(css).toMatch(/outline-color: var\(--ui-ink-primary\);\s*outline-offset: 0;/);
  expect(css).toMatch(/forced-colors: active\)\s*\{[\s\S]*content: none;[\s\S]*opacity: 1;/);
  expect(css).toMatch(/prefers-reduced-motion: reduce\)\s*\{[\s\S]*?transition: none;/);
});

test("switch aligns its checked state with the theme accent and hugs keyboard focus to the track", () => {
  const css = checkboxSwitchStyles.text;
  expect(auditCSS(checkboxSwitchStyles, standardAuditRules)).toEqual([]);
  // The checked track and thumb reuse the accent and knockout pair that Checkbox paints.
  expect(css).toContain(`border-color: ${uiTokens.accent.base};`);
  expect(css).toContain(`background: ${uiTokens.accent.base};`);
  expect(css).toContain(`background: ${uiTokens.surface.knockout};`);
  expect(css).not.toContain("var(--ui-action-primary)");
  // The unchecked thumb and RTL travel stay intact.
  expect(css).toContain(`background: ${uiTokens.control.knob};`);
  expect(css).toContain("transform: translateX(16px);");
  expect(css).toContain("transform: translateX(-16px);");
  // Checked hover stays on the accent ladder instead of flipping to the inverse action fill.
  expect(css.replace(/\s+/g, " ")).toContain(
    `border-color: color-mix(in srgb, ${uiTokens.accent.base} 85%, ${uiTokens.ink.primary});`,
  );
  expect(css.replace(/\s+/g, " ")).toContain(
    `background: color-mix(in srgb, ${uiTokens.accent.base} 94%, ${uiTokens.ink.primary});`,
  );
  // Keyboard focus hugs the track, pointer modality shows no ring, and checked focus flips to ink.
  expect(css).toMatch(
    /:not\(:where\(\[data-meowtail-focus-modality="pointer"\] \*\)\):has\([^{]*?data-slot="switch-input"[^{]*?:focus-visible\)\s+:where\(\[data-slot="switch-track"\][^{]*?\)\s*\{\s*outline: 2px solid var\(--ui-state-focus\);\s*outline-offset: -1px;\s*&\[data-checked\]\s*\{\s*outline-color: var\(--ui-ink-primary\);\s*outline-offset: 0;/,
  );
  expect(css).not.toContain("outline-offset: 2px");
});

test.each([
  <Checkbox aria-label="Choice">
    <CheckboxInput />
  </Checkbox>,
  <Switch aria-label="Setting">
    <SwitchInput />
  </Switch>,
])("a late Field error marks the static native toggle", (toggle) => {
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <Field>
      <FieldControl>{toggle}</FieldControl>
      <FieldError>Review this setting.</FieldError>
    </Field>,
  );
  const control = html.match(/<input\b[^>]*>/)?.[0];
  expect(control).toContain('type="checkbox"');
  expect(control).toContain('aria-invalid="true"');
  expect(control).toMatch(/\sdata-invalid(?=\s|>)/);
});

test("checkbox mixed is unchecked for forms, click selects, and reset restores mixed", async () => {
  const view = mountComponent(
    <form>
      <Checkbox name="choice" defaultChecked="indeterminate">
        <CheckboxInput />
        <CheckboxLabel>Choice</CheckboxLabel>
      </Checkbox>
    </form>,
  );
  const form = view.host.querySelector("form")!;
  const input = form.querySelector("input")!;
  try {
    expect(input.checked).toBe(false);
    expect(input.indeterminate).toBe(true);
    expect(new input.ownerDocument.defaultView!.FormData(form).has("choice")).toBe(false);
    input.click();
    await Promise.resolve();
    expect(input.checked).toBe(true);
    expect(input.defaultChecked).toBe(false);
    expect(input.indeterminate).toBe(false);
    form.reset();
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(input.checked).toBe(false);
    expect(input.indeterminate).toBe(true);
  } finally {
    view.unmount();
  }
});

test("controlled state, refusal and live disabled/readOnly signals share one path", async () => {
  const checked = signal(false);
  const disabled = signal(false);
  const readOnly = signal(false);
  const controller = createSwitchController();
  const seen: string[] = [];
  const view = mountComponent(
    <Switch
      checked={checked}
      disabled={disabled}
      readOnly={readOnly}
      controller={controller}
      onCheckedChange={(next, details) => {
        seen.push(`${next}:${details.reason}`);
        if (next) details.cancel();
      }}
    >
      <SwitchInput />
      <SwitchTrack>
        <SwitchThumb />
      </SwitchTrack>
      <SwitchLabel>Switch</SwitchLabel>
    </Switch>,
  );
  try {
    const input = view.host.querySelector("input")!;
    expect(controller.setChecked(true)).toBe(false);
    expect(input.checked).toBe(false);
    expect(seen).toEqual(["true:imperative"]);
    expect(controller.setChecked("indeterminate" as never)).toBe(false);
    checked.value = true;
    await Promise.resolve();
    expect(input.checked).toBe(true);
    expect(input.defaultChecked).toBe(false);
    readOnly.value = true;
    expect(controller.setChecked(false)).toBe(false);
    readOnly.value = false;
    disabled.value = true;
    expect(controller.setChecked(false)).toBe(false);
  } finally {
    view.unmount();
  }
});

test("external Field label follows an authored reactive input id", async () => {
  const id = signal("actual");
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const node = (
    <Field>
      <FieldControl>
        <Checkbox>
          <CheckboxInput id={id} />
        </Checkbox>
      </FieldControl>
      <FieldLabel>Confirm</FieldLabel>
    </Field>
  );
  const html = createWebRenderer(runtime).renderToHtml(node);
  expect(html).toContain('<label for="actual"');
  const view = mountComponent(node, runtime);
  try {
    await Promise.resolve();
    const label = view.host.querySelector("label")!;
    expect(label.htmlFor).toBe("actual");
    id.value = "changed";
    await Promise.resolve();
    expect(label.htmlFor).toBe("changed");
    expect(view.host.querySelector("input")!.id).toBe("changed");
  } finally {
    view.unmount();
  }
});

test("declared Checkbox agent actions respect cancellation", async () => {
  const seen: string[] = [];
  const view = mountComponent(
    <Checkbox
      onCheckedChange={(_value, details) => {
        seen.push(details.source);
        details.cancel();
      }}
    >
      <CheckboxInput aria-label="Choice" />
    </Checkbox>,
  );
  try {
    const bridge = createAgentBridge({ root: view.host });
    const target = bridge.snapshot().find((node) => node.part === "checkbox")!;
    await expect(
      bridge.act({ targetRef: target.ref, type: "setChecked", value: true }),
    ).rejects.toThrow("refused");
    expect(seen).toEqual(["agent"]);
  } finally {
    view.unmount();
  }
});

test("controlled reset follows its form owner and releases its listener", async () => {
  const checked = signal(true);
  const view = mountComponent(
    <form>
      <Switch checked={checked}>
        <SwitchInput aria-label="Toggle" />
      </Switch>
    </form>,
  );
  const form = view.host.querySelector("form")!;
  const input = form.querySelector("input")!;
  const reset = () =>
    form.dispatchEvent(new form.ownerDocument.defaultView!.Event("reset", { bubbles: true }));
  try {
    input.checked = false;
    reset();
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(input.checked).toBe(true);
  } finally {
    view.unmount();
  }
  form.append(input);
  form.ownerDocument.body.append(form);
  try {
    input.checked = false;
    reset();
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(input.checked).toBe(false);
  } finally {
    form.remove();
  }
});

test("a shadow form reset restores the native toggles and their controllers", async () => {
  const checkbox = createCheckboxController();
  const switchController = createSwitchController();
  const carrier = mountComponent(<div />);
  const host = carrier.host.firstElementChild!;
  const shadow = host.attachShadow({ mode: "open" });
  const content = host.ownerDocument.createElement("div");
  shadow.append(content);
  const view = createWebRenderer(createRuntime()).render(
    <form>
      <Checkbox name="choice" defaultChecked="indeterminate" controller={checkbox}>
        <CheckboxInput aria-label="Choice" />
      </Checkbox>
      <Switch name="setting" defaultChecked controller={switchController}>
        <SwitchInput aria-label="Setting" />
      </Switch>
    </form>,
    content,
  );
  try {
    const form = content.querySelector("form")!;
    const choice = form.querySelector<HTMLInputElement>('[name="choice"]')!;
    const setting = form.querySelector<HTMLInputElement>('[name="setting"]')!;
    expect(checkbox.setChecked(true)).toBe(true);
    expect(switchController.setChecked(false)).toBe(true);
    await Promise.resolve();
    expect(choice.checked).toBe(true);
    expect(setting.checked).toBe(false);
    expect(choice.defaultChecked).toBe(false);
    expect(setting.defaultChecked).toBe(true);
    const Event = form.ownerDocument.defaultView!.Event;
    form.addEventListener("reset", (event) => event.preventDefault(), { once: true });
    expect(form.dispatchEvent(new Event("reset", { bubbles: true, cancelable: true }))).toBe(false);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(checkbox.getChecked()).toBe(true);
    expect(switchController.getChecked()).toBe(false);

    form.reset();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(checkbox.getChecked()).toBe("indeterminate");
    expect(choice.checked).toBe(false);
    expect(choice.indeterminate).toBe(true);
    expect(switchController.getChecked()).toBe(true);
    expect(setting.checked).toBe(true);
  } finally {
    view.unmount();
    carrier.unmount();
  }
});

test("a later accepted toggle write wins over a deferred reset", async () => {
  const controller = createCheckboxController();
  const view = mountComponent(
    <form>
      <Checkbox controller={controller}>
        <CheckboxInput aria-label="Choice" />
      </Checkbox>
    </form>,
  );
  try {
    const form = view.host.querySelector("form")!;
    const input = form.querySelector("input")!;
    expect(controller.setChecked(true)).toBe(true);
    form.reset();
    expect(controller.setChecked("indeterminate")).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(controller.getChecked()).toBe("indeterminate");
    expect(input.indeterminate).toBe(true);

    form.addEventListener(
      "reset",
      () => {
        expect(controller.setChecked(true)).toBe(true);
      },
      { once: true },
    );
    const Event = form.ownerDocument.defaultView!.Event;
    form.dispatchEvent(new Event("reset", { bubbles: true, cancelable: true }));
    // Model browser reset ordering. Happy DOM resets the value before dispatching the event.
    input.checked = input.defaultChecked;
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(controller.getChecked()).toBe(true);
    expect(input.checked).toBe(true);
  } finally {
    view.unmount();
  }
});

test("a canceled toggle reset leaves an earlier accepted reset pending", async () => {
  const controller = createSwitchController();
  const view = mountComponent(
    <form>
      <Switch controller={controller}>
        <SwitchInput aria-label="Setting" />
      </Switch>
    </form>,
  );
  try {
    const form = view.host.querySelector("form")!;
    const input = form.querySelector("input")!;
    expect(controller.setChecked(true)).toBe(true);
    form.reset();
    const Event = form.ownerDocument.defaultView!.Event;
    form.addEventListener("reset", (event) => event.preventDefault(), { once: true });
    expect(form.dispatchEvent(new Event("reset", { bubbles: true, cancelable: true }))).toBe(false);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(controller.getChecked()).toBe(false);
    expect(input.checked).toBe(false);
  } finally {
    view.unmount();
  }
});
