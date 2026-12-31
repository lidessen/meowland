import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h, type Child } from "meowjsx";
import { mapSignal, signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldLabel,
  Fieldset,
  FieldsetContent,
  FieldsetDescription,
  FieldsetLegend,
  Input,
  NumberInput,
  NumberInputControl,
  Textarea,
  Select,
  SelectTrigger,
  SelectContent,
  SelectList,
  Autocomplete,
  AutocompleteInput,
  AutocompleteContent,
  AutocompleteList,
} from "../../../src";
import { createMeowtail } from "../../../src/registry";

test("Field uses explicit dynamic ids on the actual composite controls", async () => {
  const selectId = signal("choice-trigger");
  const inputId = signal("suggestion-input");
  const view = mount(
    <div>
      <Field>
        <FieldControl>
          <Select items={[]}>
            <SelectTrigger id={selectId} />
            <SelectContent>
              <SelectList />
            </SelectContent>
          </Select>
        </FieldControl>
        <FieldLabel>Choice</FieldLabel>
      </Field>
      <Field>
        <FieldControl>
          <Autocomplete items={[]}>
            <AutocompleteInput id={inputId} />
            <AutocompleteContent>
              <AutocompleteList />
            </AutocompleteContent>
          </Autocomplete>
        </FieldControl>
        <FieldLabel>Suggestion</FieldLabel>
      </Field>
    </div>,
  );
  try {
    const labels = view.host.querySelectorAll<HTMLLabelElement>("label");
    await Promise.resolve();
    expect(labels[0]!.htmlFor).toBe("choice-trigger");
    expect(labels[1]!.htmlFor).toBe("suggestion-input");
    selectId.value = "next-choice";
    inputId.value = "next-suggestion";
    await Promise.resolve();
    expect(labels[0]!.htmlFor).toBe("next-choice");
    expect(labels[1]!.htmlFor).toBe("next-suggestion");
    expect(view.host.querySelector("#next-choice")?.tagName).toBe("BUTTON");
    expect(view.host.querySelector("#next-suggestion")?.tagName).toBe("INPUT");
  } finally {
    view.unmount();
  }
});

const dom = new Window() as unknown as Record<string, unknown>;
for (const key of ["document", "HTMLElement", "HTMLInputElement", "Element", "Node"]) {
  Object.defineProperty(globalThis, key, {
    value: dom[key],
    configurable: true,
    writable: true,
  });
}

function mount(node: Child) {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const host = document.createElement("div");
  document.body.append(host);
  const mounted = createWebRenderer(runtime).render(node, host);
  return {
    host,
    unmount() {
      mounted.unmount();
      host.remove();
    },
  };
}

test("live messages appear, change and clear without replacing the control or its message parts", async () => {
  const description = signal<Child>(undefined);
  const error = signal<Child>(undefined);
  const hostDescription = signal<string | undefined>("host-help");
  const view = mount(
    <Field>
      <FieldLabel>Title</FieldLabel>
      <FieldDescription id="title-description">{description}</FieldDescription>
      <FieldControl>
        <Input id="title" aria-describedby={hostDescription} />
      </FieldControl>
      <FieldError id="title-error">{error}</FieldError>
    </Field>,
  );
  try {
    const input = view.host.querySelector("input")!;
    const root = view.host.querySelector("[data-slot='field']")!;
    const hint = view.host.querySelector<HTMLElement>("[data-slot='field-description']")!;
    const feedback = view.host.querySelector<HTMLElement>("[data-slot='field-error']")!;
    input.value = "Unsaved title";
    input.focus();
    input.setSelectionRange(2, 7);

    expect(hint.hidden).toBe(true);
    expect(feedback.hidden).toBe(true);
    expect(input.getAttribute("aria-describedby")).toBe("host-help");
    expect(input.getAttribute("aria-invalid")).toBe("false");
    expect(view.host.querySelector("label")!.htmlFor).toBe(input.id);

    description.value = "A public title";
    error.value = "Title is required";
    await Promise.resolve();
    expect(hint.hidden).toBe(false);
    expect(hint.textContent).toBe("A public title");
    expect(feedback.hidden).toBe(false);
    expect(feedback.textContent).toBe("Title is required");
    expect(input.getAttribute("aria-describedby")).toBe("host-help title-description title-error");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(root.getAttribute("data-invalid")).toBe("");

    hostDescription.value = "host-details title-error";
    description.value = "Shown beside the preview";
    error.value = "Choose a different title";
    await Promise.resolve();
    expect(hint.textContent).toBe("Shown beside the preview");
    expect(feedback.textContent).toBe("Choose a different title");
    expect(input.getAttribute("aria-describedby")).toBe(
      "host-details title-error title-description",
    );

    description.value = "";
    error.value = null;
    await Promise.resolve();
    expect(hint.hidden).toBe(true);
    expect(feedback.hidden).toBe(true);
    expect(input.getAttribute("aria-describedby")).toBe("host-details title-error");
    expect(input.getAttribute("aria-invalid")).toBe("false");
    expect(root.hasAttribute("data-invalid")).toBe(false);

    hostDescription.value = undefined;
    await Promise.resolve();
    expect(input.hasAttribute("aria-describedby")).toBe(false);
    expect(view.host.querySelector("input")).toBe(input);
    expect(view.host.querySelector("[data-slot='field-description']")).toBe(hint);
    expect(view.host.querySelector("[data-slot='field-error']")).toBe(feedback);
    expect(input.value).toBe("Unsaved title");
    expect(document.activeElement).toBe(input);
    expect([input.selectionStart, input.selectionEnd]).toEqual([2, 7]);
  } finally {
    view.unmount();
  }
});

test("explicit invalid state wins and an omitted Field state preserves the host attribute", async () => {
  const invalid = signal(false);
  const error = signal<Child>("Review the value");
  const hostInvalid = signal("grammar");
  const view = mount(
    <div>
      <Field invalid={false}>
        <FieldLabel>Explicit false</FieldLabel>
        <FieldControl>
          <Input id="explicit" aria-invalid="true" />
        </FieldControl>
        <FieldError>{error}</FieldError>
      </Field>
      <Field invalid={invalid}>
        <FieldLabel>Controlled</FieldLabel>
        <FieldControl>
          <Input id="controlled" />
        </FieldControl>
        <FieldError>{error}</FieldError>
      </Field>
      <Field>
        <FieldLabel>Host state</FieldLabel>
        <FieldControl>
          <Input id="host-state" aria-invalid={hostInvalid} />
        </FieldControl>
      </Field>
    </div>,
  );
  try {
    const explicit = view.host.querySelector("#explicit")!;
    const controlled = view.host.querySelector("#controlled")!;
    const host = view.host.querySelector("#host-state")!;
    expect(explicit.getAttribute("aria-invalid")).toBe("false");
    expect(controlled.getAttribute("aria-invalid")).toBe("false");
    expect(host.getAttribute("aria-invalid")).toBe("grammar");
    invalid.value = true;
    hostInvalid.value = "spelling";
    error.value = "";
    await Promise.resolve();
    expect(explicit.getAttribute("aria-invalid")).toBe("false");
    expect(controlled.getAttribute("aria-invalid")).toBe("true");
    expect(host.getAttribute("aria-invalid")).toBe("spelling");
    invalid.value = false;
    await Promise.resolve();
    expect(controlled.getAttribute("aria-invalid")).toBe("false");
  } finally {
    view.unmount();
  }
});

test("empty top-level messages hide and remove their ids while zero remains content", async () => {
  const message = signal<Child>(0);
  const view = mount(
    <Field>
      <FieldLabel>Count</FieldLabel>
      <FieldDescription id="count-help">{message}</FieldDescription>
      <FieldControl>
        <input />
      </FieldControl>
      <FieldError id="count-error">{message}</FieldError>
    </Field>,
  );
  try {
    const input = view.host.querySelector("input")!;
    const hint = view.host.querySelector<HTMLElement>("#count-help")!;
    const feedback = view.host.querySelector<HTMLElement>("#count-error")!;
    expect(hint.hidden).toBe(false);
    expect(hint.textContent).toBe("0");
    await Promise.resolve();
    expect(input.getAttribute("aria-describedby")).toBe("count-help count-error");
    for (const value of [null, undefined, false, "", "   ", "\n\t", [], [null, "", "  "]]) {
      message.value = value;
      await Promise.resolve();
      expect(hint.hidden).toBe(true);
      expect(feedback.hidden).toBe(true);
      expect(input.hasAttribute("aria-describedby")).toBe(false);
      expect(input.getAttribute("aria-invalid")).toBe("false");
    }
    message.value = 0;
    await Promise.resolve();
    expect(hint.hidden).toBe(false);
    expect(feedback.hidden).toBe(false);
    expect(hint.textContent).toBe("0");
    expect(input.getAttribute("aria-describedby")).toBe("count-help count-error");
  } finally {
    view.unmount();
  }
});

test("multiple controls keep the caller's manual associations", async () => {
  const error = signal<Child>(undefined);
  const view = mount(
    <Fieldset>
      <FieldsetLegend>Range</FieldsetLegend>
      <FieldsetContent>
        <input id="start" aria-describedby="range-error" aria-invalid="grammar" />
        <input id="end" aria-describedby="range-error" />
      </FieldsetContent>
      <FieldsetDescription id="range-error">{error}</FieldsetDescription>
    </Fieldset>,
  );
  try {
    error.value = "End must follow start";
    await Promise.resolve();
    expect(view.host.querySelector("#start")!.getAttribute("aria-invalid")).toBe("grammar");
    expect(view.host.querySelector("#end")!.hasAttribute("aria-invalid")).toBe(false);
    for (const input of view.host.querySelectorAll("input"))
      expect(input.getAttribute("aria-describedby")).toBe("range-error");
  } finally {
    view.unmount();
  }
});

test("Field generates unique ids for the control and its messages", async () => {
  const view = mount(
    <Field>
      <FieldLabel>Email</FieldLabel>
      <FieldDescription>Used for receipts</FieldDescription>
      <FieldControl>
        <Input />
      </FieldControl>
      <FieldError>Enter an email</FieldError>
    </Field>,
  );
  try {
    const input = view.host.querySelector("input")!;
    await Promise.resolve();
    expect(input.id).toMatch(/^field-\d+$/);
    expect(view.host.querySelector("label")!.htmlFor).toBe(input.id);
    const hint = view.host.querySelector<HTMLElement>("[data-slot=field-description]")!;
    const feedback = view.host.querySelector<HTMLElement>("[data-slot=field-error]")!;
    expect(input.getAttribute("aria-describedby")).toBe(`${hint.id} ${feedback.id}`);
    expect(feedback.textContent).toBe("Enter an email");
  } finally {
    view.unmount();
  }
});

test("Field keeps the control's own id, and two fields never share one", async () => {
  const view = mount(
    <div>
      <Field>
        <FieldLabel>Name</FieldLabel>
        <FieldControl>
          <Input id="host-name" />
        </FieldControl>
      </Field>
      <Field>
        <FieldLabel>First</FieldLabel>
        <FieldControl>
          <Input />
        </FieldControl>
      </Field>
      <Field>
        <FieldLabel>Second</FieldLabel>
        <FieldControl>
          <Input />
        </FieldControl>
      </Field>
    </div>,
  );
  try {
    await Promise.resolve();
    const [named, first, second] = [...view.host.querySelectorAll("input")];
    const labels = [...view.host.querySelectorAll("label")];
    expect(named!.id).toBe("host-name");
    expect(labels[0]!.htmlFor).toBe("host-name");
    expect(first!.id).not.toBe(second!.id);
    expect(labels[1]!.htmlFor).toBe(first!.id);
    expect(labels[2]!.htmlFor).toBe(second!.id);
  } finally {
    view.unmount();
  }
});

test("static Field wiring resolves authored ids regardless of part order", () => {
  const web = createWebRenderer(createRuntime());
  const html = web.renderToHtml(
    <Field>
      <FieldControl>
        <input id={signal("customer")} aria-label="Customer account" aria-describedby="host-help" />
      </FieldControl>
      <FieldError id="customer-error">Choose another account</FieldError>
      <FieldLabel>Customer</FieldLabel>
      <FieldDescription id="customer-help">This account will appear on receipts</FieldDescription>
    </Field>,
  );
  expect(html).toContain('id="customer"');
  expect(html).toContain('for="customer"');
  expect(html).toContain('aria-label="Customer account"');
  expect(html).toContain('aria-describedby="host-help customer-help customer-error"');
  expect(html).toContain('aria-invalid="true"');
  expect(html).toMatch(/<div[^>]*\sdata-invalid(?=\s|>)[^>]*data-slot="field"/);
});

test("static text controls expose required and late Field error state on the native element", () => {
  const web = createWebRenderer(createRuntime());
  const html = web.renderToHtml(
    <Field>
      <FieldControl>
        <Textarea name="notes" required />
      </FieldControl>
      <FieldError>Explain the request.</FieldError>
    </Field>,
  );
  const control = html.match(/<textarea\b[^>]*>/)?.[0];
  expect(control).toMatch(/\srequired(?=\s|>)/);
  expect(control).toMatch(/\sdata-required(?=\s|>)/);
  expect(control).toContain('aria-invalid="true"');
  expect(control).toMatch(/\sdata-invalid(?=\s|>)/);
});

test("static NumberInput exposes a late Field error on the native number input", () => {
  const web = createWebRenderer(createRuntime());
  const html = web.renderToHtml(
    <Field>
      <FieldControl>
        <NumberInput name="count">
          <NumberInputControl />
        </NumberInput>
      </FieldControl>
      <FieldError>Enter the number of seats.</FieldError>
    </Field>,
  );
  const control = html.match(/<input\b[^>]*>/)?.[0];
  expect(control).toContain('type="number"');
  expect(control).toContain('aria-invalid="true"');
  expect(control).toMatch(/\sdata-invalid(?=\s|>)/);
});

test("changing an authored control id updates its label without replacing the node", async () => {
  const id = signal("initial-id");
  const show = signal(true);
  const view = mount(
    <Field>
      <FieldControl>
        <input id={id} />
      </FieldControl>
      <FieldLabel>Name</FieldLabel>
      {mapSignal(show, (visible) =>
        visible ? <FieldDescription id="hint">Public name</FieldDescription> : null,
      )}
    </Field>,
  );
  try {
    await Promise.resolve();
    const control = view.host.querySelector("input")!;
    expect(view.host.querySelector("label")?.htmlFor).toBe("initial-id");
    expect(control.getAttribute("aria-describedby")).toBe("hint");
    id.value = "new-id";
    show.value = false;
    await Promise.resolve();
    expect(view.host.querySelector("input")).toBe(control);
    expect(control.id).toBe("new-id");
    expect(view.host.querySelector("label")?.htmlFor).toBe("new-id");
    expect(control.hasAttribute("aria-describedby")).toBe(false);
  } finally {
    view.unmount();
  }
});
