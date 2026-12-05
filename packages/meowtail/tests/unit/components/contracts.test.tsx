import { expect, test } from "bun:test";
import { createRuntime, createThemePlugin, h, type Child } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { mountComponent } from "./mount";
import { createMeowtail } from "../../../src/registry";
import {
  Alert,
  Button,
  RadioGroup,
  RadioGroupLabel,
  RadioGroupItem,
  RadioGroupItemLabel,
  CredentialSource,
  Fieldset,
  FieldsetContent,
  FieldsetLegend,
  HoverCard,
  HoverCardTrigger,
  HoverCardContent,
  Item,
  ItemTitle,
  ItemContent,
  NumberInput,
  NumberInputDecrement,
  NumberInputControl,
  NumberInputIncrement,
  SearchInput,
  Slider,
  SliderControl,
  SliderTrack,
  SliderThumb,
  SliderValue,
  Stat,
  StatLabel,
  StatValue,
  Badge,
  Card,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogHeaderEyebrow,
  DialogHeaderTitle,
  DialogHeaderDescription,
  DialogHeaderIdentity,
  DialogHeaderActions,
  DialogTitle,
  DialogDescription,
  DialogPanel,
  Empty,
  EmptyAction,
  EmptyIllustration,
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldLabel,
  Input,
  Link,
  Text,
  Prose,
  Progress,
  SidebarMenuButton,
  Separator,
  Textarea,
  Toolbar,
} from "../../../src/components";
import { AlertTitle, AlertDescription } from "../../../src/components";
import { SidebarMenuIcon, SidebarMenuLabel, SidebarMenuBadge } from "../../../src/components";

function web() {
  const result = createRuntime();
  result.use(createMeowtail());
  return createWebRenderer(result);
}

test("style option signals update normalized selections and preserve native props", () => {
  const app = web();
  const variant = signal<"quiet" | "outline" | undefined>("quiet");
  const view = (
    <Button variant={variant} size="small" className="caller" type="submit" disabled>
      Send
    </Button>
  );
  const first = app.renderToHtml(view);
  expect(first).toContain('class="caller"');
  expect(first).toContain('data-slot="button"');
  expect(first).toContain('data-option-button-size="small"');
  expect(first).toContain('data-option-button-variant="quiet"');
  expect(first).toContain('type="submit"');
  expect(first).toMatch(/\sdisabled(?:\s|>)/);
  expect(first).not.toMatch(/\s(?:variant|size)="/);
  variant.value = "outline";
  expect(app.renderToHtml(view)).toContain('data-option-button-variant="outline"');
  variant.value = undefined;
  expect(app.renderToHtml(view)).toContain('data-option-button-variant="solid"');
});

test("icon and badge selections accept signals and restore per-instance defaults", () => {
  const app = web();
  const size = signal<"icon-small" | undefined>("icon-small");
  const tone = signal<"danger" | undefined>("danger");
  const view = [
    <Button variant="quiet" aria-label="Close" size={size} disabled>
      ×
    </Button>,
    <Badge tone={tone}>{3}</Badge>,
  ];
  const html = app.renderToHtml(view);
  expect(html).toContain('aria-label="Close"');
  expect(html).toContain('data-option-button-size="icon-small"');
  expect(html).toContain('data-option-badge-tone="danger"');
  size.value = undefined;
  tone.value = undefined;
  const reset = app.renderToHtml(view);
  expect(reset).toContain('data-option-button-size="default"');
  expect(reset).toContain('data-option-badge-tone="neutral"');
});

test("Alert binds tone to its own root and title without leaking into nested instances", () => {
  const app = web();
  const tone = signal<"danger" | "success">("danger");
  const view = (
    <Alert priority="assertive" tone={tone}>
      <AlertTitle>{"Outer"}</AlertTitle>
      <AlertDescription>
        <Alert>
          <AlertTitle>{"Inner"}</AlertTitle>
          <AlertDescription>Body</AlertDescription>
        </Alert>
      </AlertDescription>
    </Alert>
  );
  const html = app.renderToHtml(view);
  expect(html.match(/data-option-alert-tone="danger"/g)).toHaveLength(2);
  expect(html.match(/data-option-alert-tone="info"/g)).toHaveLength(2);
  expect(html).toContain('role="alert"');
  expect(html).toContain('role="status"');
  expect(html).not.toMatch(/\stone="/);
  tone.value = "success";
  const updated = app.renderToHtml(view);
  expect(updated.match(/data-option-alert-tone="success"/g)).toHaveLength(2);
  expect(updated.match(/data-option-alert-tone="info"/g)).toHaveLength(2);
});

test("unthemed base components preserve caller classes and native semantics", () => {
  const html = web().renderToHtml(
    <main>
      <Card render={(part) => <article {...part} />} className="feature-card">
        <Badge tone="accent" size="small" className="host-badge">
          {2}
        </Badge>
        <Field>
          <FieldLabel>Title</FieldLabel>
          <FieldDescription id="title-description">Required</FieldDescription>
          <FieldControl>
            <Input id="title" name="title" required />
          </FieldControl>
          <FieldError id="title-error">Missing</FieldError>
        </Field>
        <Textarea name="copy" defaultValue="Draft" />
        <Separator orientation="vertical" />
        <SidebarMenuButton current>
          <SidebarMenuIcon>{"N"}</SidebarMenuIcon>
          <SidebarMenuLabel>{"Notes"}</SidebarMenuLabel>
          <SidebarMenuBadge>{"2"}</SidebarMenuBadge>
        </SidebarMenuButton>
        <Button variant="quiet" size="icon" type="submit" aria-label="Close">
          ×
        </Button>
        <Toolbar aria-label="Edit tools">
          <Button variant="quiet" size="icon" aria-label="Search">
            ⌕
          </Button>
        </Toolbar>
        <Button variant="quiet" size="small">
          Add
        </Button>
        <Empty title="Empty" copy="Add a note">
          <EmptyIllustration />
          <EmptyAction>Create</EmptyAction>
        </Empty>
      </Card>
      <Dialog open>
        <DialogContent keepMounted>
          <DialogPanel render={(part) => <form {...part} />} method="dialog">
            <DialogHeader>
              <DialogHeaderIdentity>
                <DialogHeaderEyebrow>{"Note"}</DialogHeaderEyebrow>
                <DialogTitle id="dialog-title" render={(part) => <DialogHeaderTitle {...part} />}>
                  {"Confirm"}
                </DialogTitle>
                <DialogDescription
                  id="dialog-description"
                  render={(part) => <DialogHeaderDescription {...part} />}
                >
                  {"Review"}
                </DialogDescription>
              </DialogHeaderIdentity>
              <DialogHeaderActions>{"Close"}</DialogHeaderActions>
            </DialogHeader>
            <DialogFooter>Actions</DialogFooter>
          </DialogPanel>
        </DialogContent>
      </Dialog>
    </main>,
  );
  expect(html).toContain('<article class="feature-card"');
  expect(html).toContain('data-card-depth="0"');
  expect(html).toContain('data-option-badge-tone="accent"');
  expect(html).toContain('<label for="title" data-slot="field-label">Title</label>');
  expect(html).toContain('id="title-description" data-slot="field-description">Required</span>');
  expect(html).toContain('id="title-error" data-slot="field-error">Missing</span>');
  expect(html).toContain('aria-describedby="title-description title-error"');
  expect(html).toContain('aria-invalid="true"');
  expect(html).toContain('id="title" name="title" required');
  expect(html).toContain(
    '<textarea name="copy" value="Draft" data-slot="textarea">Draft</textarea>',
  );
  expect(html).toContain('role="separator" aria-orientation="vertical"');
  expect(html).toContain('aria-current="page"');
  expect(html).toContain('type="submit" aria-label="Close"');
  expect(html).toMatch(
    /<div(?=[^>]*aria-label="Edit tools")(?=[^>]*role="toolbar")(?=[^>]*aria-orientation="horizontal")/,
  );
  expect(html).toContain('aria-labelledby="dialog-title"');
  expect(html).toContain('aria-describedby="dialog-description"');
  expect(html).toMatch(
    /<h2(?=[^>]*id="dialog-title")(?=[^>]*data-slot="dialog-title")(?=[^>]*data-meowcss-part="dialog-header-title")[^>]*>Confirm<\/h2>/,
  );
  expect(html).toMatch(
    /<p(?=[^>]*id="dialog-description")(?=[^>]*data-slot="dialog-description")(?=[^>]*data-meowcss-part="dialog-header-description")[^>]*>Review<\/p>/,
  );
  expect(html).toContain('<form method="dialog" data-slot="dialog-panel">');
  expect(html).not.toMatch(/\s(?:tone|size|active|orientation|as|label|variant)="/);
});

test("registered components expose stable parts without a visual plugin", () => {
  const app = web();
  const cases: [Child, string[]][] = [
    [<Card />, ["card"]],
    [<Badge />, ["badge"]],
    [<Input />, ["input"]],
    [<Progress aria-label="Copying" value={1} max={4} />, ["progress", "progress-bar"]],
    [<Link href="#docs">Docs</Link>, ["link"]],
    [<Text />, ["text"]],
    [<Prose />, ["prose"]],
    [<Textarea />, ["textarea"]],
    [
      <Button variant="quiet" size="icon" aria-label="Close">
        ×
      </Button>,
      ["button"],
    ],
    [<Toolbar aria-label="Edit tools" />, ["toolbar"]],
    [<Separator />, ["separator"]],
    [
      <SidebarMenuButton current>
        <SidebarMenuIcon>{"N"}</SidebarMenuIcon>
        <SidebarMenuLabel>{"Notes"}</SidebarMenuLabel>
        <SidebarMenuBadge>{"2"}</SidebarMenuBadge>
      </SidebarMenuButton>,
      [
        "sidebar-menu-button",
        "sidebar-menu-button-icon",
        "sidebar-menu-button-label",
        "sidebar-menu-button-badge",
      ],
    ],
    [
      <Field>
        <FieldLabel>Title</FieldLabel>
        <FieldDescription>Required</FieldDescription>
        <FieldControl>
          <Input />
        </FieldControl>
        <FieldError>Missing</FieldError>
      </Field>,
      ["field", "field-label", "field-description", "field-control", "field-error"],
    ],
    [<Dialog />, ["dialog"]],
    [<DialogPanel />, ["dialog-panel"]],
    [<DialogFooter />, ["dialog-footer"]],
    [
      <DialogHeader>
        <DialogHeaderIdentity>
          <DialogHeaderEyebrow>{"Note"}</DialogHeaderEyebrow>
          <DialogHeaderTitle>{"Title"}</DialogHeaderTitle>
          <DialogHeaderDescription>{"Review"}</DialogHeaderDescription>
        </DialogHeaderIdentity>
        <DialogHeaderActions>{"Close"}</DialogHeaderActions>
      </DialogHeader>,
      [
        "dialog-header",
        "dialog-header-identity",
        "dialog-header-eyebrow",
        "dialog-header-title",
        "dialog-header-description",
        "dialog-header-actions",
      ],
    ],
    [
      <Empty title="Empty" copy="Add a note">
        <EmptyIllustration />
        <EmptyAction>Create</EmptyAction>
      </Empty>,
      ["empty", "empty-illustration", "empty-title", "empty-description", "empty-action"],
    ],
  ];
  for (const [view, parts] of cases) {
    const html = app.renderToHtml(view);
    for (const part of parts) expect(html).toContain(`data-slot="${part}"`);
  }
});

test("theme sees original visual props while native elements do not", () => {
  const app = web();
  const seen: unknown[] = [];
  app.runtime.use(
    createThemePlugin({
      name: "host-style",
      resolve({ component }) {
        if (component.component !== "badge" || component.part !== "root") return null;
        seen.push(component.componentProps);
        return { className: `custom-${component.componentProps?.tone}` };
      },
    }),
  );
  const html = app.renderToHtml(
    <Badge tone="warning" size="small" className="host">
      {5}
    </Badge>,
  );
  expect(seen).toEqual([
    expect.objectContaining({ tone: "warning", size: "small", className: "host" }),
  ]);
  expect(html).toContain('class="host custom-warning"');
  expect(html).toContain('data-option-badge-tone="warning"');
  const nav = app.renderToHtml(
    <SidebarMenuButton className="host" current>
      <SidebarMenuLabel>{"Notes"}</SidebarMenuLabel>
    </SidebarMenuButton>,
  );
  expect(nav).toContain('class="host" aria-current="page"');
});

test("navigation retains zero as meaningful badge content", () => {
  const app = web();
  expect(
    app.renderToHtml(
      <SidebarMenuButton>
        <SidebarMenuLabel>{"Waiting for review"}</SidebarMenuLabel>
        <SidebarMenuBadge>{0}</SidebarMenuBadge>
      </SidebarMenuButton>,
    ),
  ).toContain('<span data-slot="sidebar-menu-button-badge">0</span>');
  expect(
    app.renderToHtml(
      <SidebarMenuButton>
        <SidebarMenuLabel>{"Waiting for review"}</SidebarMenuLabel>
      </SidebarMenuButton>,
    ),
  ).not.toContain('data-slot="sidebar-menu-button-badge"');
});

test("empty states preserve caller status semantics and identity", () => {
  const html = web().renderToHtml(
    <Empty
      id="empty-records"
      role="status"
      aria-live="polite"
      title="No records"
      density="compact"
    />,
  );
  expect(html).toContain('id="empty-records"');
  expect(html).toContain('role="status"');
  expect(html).toContain('aria-live="polite"');
  expect(html).toContain('data-option-empty-density="compact"');
  expect(html).not.toContain(' density="compact"');
});

test("empty states show artwork only when the caller composes an illustration", () => {
  const app = web();
  const stack = app.renderToHtml(
    <Empty title="Empty">
      <EmptyIllustration />
    </Empty>,
  );
  expect(stack).toContain("meow-empty-stack");
  expect(stack).toContain('data-slot="empty-illustration"');
  const custom = app.renderToHtml(
    <Empty title="Empty">
      <EmptyIllustration>
        <span data-mark>Mark</span>
      </EmptyIllustration>
    </Empty>,
  );
  expect(custom).toContain("data-mark");
  expect(custom).toContain('data-slot="empty-illustration"');
  expect(custom).not.toContain("meow-empty-stack");
  const quiet = app.renderToHtml(<Empty title="Empty" />);
  expect(quiet).not.toContain('data-slot="empty-illustration"');
  expect(quiet).toContain('data-slot="empty-title"');
});

test("input and display signals update mounted components and guard changes", async () => {
  const disabled = signal(false);
  const readOnly = signal(false);
  const selected = signal(false);
  const value = signal<Child>("First");
  const changes: string[] = [];
  const view = mountComponent(
    <div>
      <RadioGroup disabled={disabled} onValueChange={() => changes.push("choice")}>
        <RadioGroupLabel>Choice</RadioGroupLabel>
        <RadioGroupItem value="one">
          <RadioGroupItemLabel>One</RadioGroupItemLabel>
        </RadioGroupItem>
      </RadioGroup>
      <Fieldset disabled={disabled}>
        <FieldsetLegend>Fields</FieldsetLegend>
        <FieldsetContent>
          <input />
        </FieldsetContent>
      </Fieldset>
      <CredentialSource
        id="credentials"
        source="environment"
        environmentName="KEY"
        apiKey=""
        keepStored={false}
        hasStored={false}
        disabled={disabled}
        onSourceChange={() => changes.push("source")}
        onEnvironmentChange={() => changes.push("environment")}
        onKeyChange={() => changes.push("key")}
        onReplace={() => changes.push("replace")}
        onCheck={() => changes.push("check")}
      />
      <NumberInput
        aria-label="Number"
        disabled={disabled}
        readOnly={readOnly}
        onValueChange={() => changes.push("number")}
      >
        <NumberInputDecrement />
        <NumberInputControl />
        <NumberInputIncrement />
      </NumberInput>
      <SearchInput
        aria-label="Search"
        disabled={disabled}
        readOnly={readOnly}
        onValueChange={() => changes.push("search")}
      />
      <Slider aria-label="Volume" disabled={disabled} onValueChange={() => changes.push("slider")}>
        <SliderControl />
        <SliderTrack>
          <SliderThumb />
        </SliderTrack>
        <SliderValue />
      </Slider>
      <Item render={(part) => <a {...part} href="#one" />} current={selected}>
        <ItemContent>
          <ItemTitle>{"One"}</ItemTitle>
        </ItemContent>
      </Item>
      <Stat>
        <StatLabel>{"Count"}</StatLabel>
        <StatValue>{value}</StatValue>
      </Stat>
    </div>,
  );
  try {
    const dom = view.host.ownerDocument.defaultView!;
    const fieldsets = view.host.querySelectorAll("fieldset");
    const radio = view.host.querySelector<HTMLInputElement>('input[type="radio"]')!;
    const select = view.host.querySelector<HTMLSelectElement>("select")!;
    const environment = view.host.querySelector<HTMLInputElement>("#credentials-environment")!;
    const check = Array.from(view.host.querySelectorAll("button")).find((button) =>
      button.textContent?.includes("Check environment"),
    )!;
    const number = view.host.querySelector<HTMLInputElement>('input[type="number"]')!;
    const steps = view.host.querySelectorAll<HTMLButtonElement>(
      '[aria-label="Decrease"], [aria-label="Increase"]',
    );
    const search = view.host.querySelector<HTMLInputElement>('input[type="search"]')!;
    const slider = view.host.querySelector<HTMLInputElement>('input[type="range"]')!;
    const item = view.host.querySelector<HTMLAnchorElement>('a[href="#one"]')!;
    expect(radio.disabled).toBe(false);
    expect(item.hasAttribute("data-current")).toBe(false);
    expect(view.host.textContent).toContain("First");
    disabled.value = true;
    selected.value = true;
    value.value = "Second";
    await Promise.resolve();
    expect([...fieldsets].every((node) => node.disabled)).toBe(true);
    expect(
      [radio, select, environment, check, number, search, slider, ...steps].every(
        (node) => node.disabled,
      ),
    ).toBe(true);
    expect(item.hasAttribute("data-current")).toBe(true);
    expect(item.getAttribute("aria-current")).toBe("page");
    expect(view.host.textContent).toContain("Second");
    radio.checked = true;
    radio.dispatchEvent(new dom.Event("change"));
    select.dispatchEvent(new dom.Event("change"));
    environment.dispatchEvent(new dom.Event("input"));
    check.dispatchEvent(new dom.Event("click"));
    number.dispatchEvent(new dom.KeyboardEvent("keydown", { key: "ArrowUp" }));
    search.value = "disabled query";
    search.dispatchEvent(new dom.Event("input"));
    slider.dispatchEvent(new dom.Event("input"));
    expect(changes).toEqual([]);
    disabled.value = false;
    readOnly.value = true;
    selected.value = false;
    await Promise.resolve();
    expect(number.readOnly).toBe(true);
    expect(search.readOnly).toBe(true);
    expect([...steps].every((button) => button.disabled)).toBe(true);
    expect(radio.disabled).toBe(false);
    expect(item.hasAttribute("data-current")).toBe(false);
    expect(item.hasAttribute("aria-current")).toBe(false);
    number.dispatchEvent(new dom.KeyboardEvent("keydown", { key: "ArrowUp" }));
    search.value = "read-only query";
    search.dispatchEvent(new dom.Event("input"));
    expect(changes).toEqual([]);
    readOnly.value = false;
    await Promise.resolve();
    steps[1]!.click();
    search.value = "active query";
    search.dispatchEvent(new dom.Event("input"));
    expect(changes).toEqual(["number", "search"]);
  } finally {
    view.unmount();
  }
});

test("hover card cancels pending opens and closes when disabled changes", async () => {
  const disabled = signal(false);
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const originalGetComputedStyle = Object.getOwnPropertyDescriptor(globalThis, "getComputedStyle");
  const view = mountComponent(
    <HoverCard disabled={disabled} delay={20}>
      <HoverCardTrigger render={(bindings) => <button {...bindings}>Open preview</button>} />
      <HoverCardContent>Preview</HoverCardContent>
    </HoverCard>,
  );
  try {
    const dom = view.host.ownerDocument.defaultView!;
    Object.defineProperty(globalThis, "window", { value: dom, configurable: true });
    Object.defineProperty(globalThis, "getComputedStyle", {
      value: dom.getComputedStyle.bind(dom),
      configurable: true,
    });
    const root = view.host.firstElementChild!;
    const trigger = view.host.querySelector<HTMLButtonElement>("button")!;
    const panel = view.host.querySelector<HTMLElement>("[popover]")!;
    let shown = false;
    const matches = panel.matches.bind(panel);
    Object.defineProperties(panel, {
      matches: {
        configurable: true,
        writable: true,
        value: ((selector: string) =>
          selector === ":popover-open" ? shown : matches(selector)) as typeof panel.matches,
      },
      showPopover: {
        configurable: true,
        writable: true,
        value: () => {
          shown = true;
        },
      },
      hidePopover: {
        configurable: true,
        writable: true,
        value: () => {
          shown = false;
        },
      },
    });
    root.dispatchEvent(new dom.PointerEvent("pointerenter", { pointerType: "mouse" }));
    disabled.value = true;
    await new Promise((resolve) => setTimeout(resolve, 35));
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    trigger.click();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    disabled.value = false;
    await Promise.resolve();
    trigger.click();
    await Promise.resolve();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    disabled.value = true;
    await Promise.resolve();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  } finally {
    view.unmount();
    await new Promise((resolve) => setTimeout(resolve, 0));
    if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
    else Reflect.deleteProperty(globalThis, "window");
    if (originalGetComputedStyle)
      Object.defineProperty(globalThis, "getComputedStyle", originalGetComputedStyle);
    else Reflect.deleteProperty(globalThis, "getComputedStyle");
  }
});

test("an icon-only Button warns when it has no accessible name", () => {
  const app = web();
  const warn = console.warn;
  const messages: string[] = [];
  console.warn = (message: string) => void messages.push(message);
  try {
    app.renderToHtml(<Button size="icon">×</Button>);
    app.renderToHtml(
      <Button size="icon-small" aria-label="Close">
        ×
      </Button>,
    );
    app.renderToHtml(<Button>Save</Button>);
  } finally {
    console.warn = warn;
  }
  expect(messages).toEqual(["Button requires aria-label or aria-labelledby."]);
});
