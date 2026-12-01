import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
// Fragment is required by the classic JSX transform.
// eslint-disable-next-line no-unused-vars
import { Fragment } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import {
  Select,
  SelectContent,
  SelectEmpty,
  SelectIndicator,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectItemLabel,
  SelectList,
  SelectSearch,
  SelectTrigger,
  SelectValue,
  createSelectController,
} from "../../../src/components/select";
import { mountComponent } from "./mount";
import { createAgentBridge } from "../../../src/agent/bridge";
import { Field, FieldControl, FieldDescription, FieldLabel } from "../../../src/components/field";

const items = [
  { value: "draft", label: "Keep draft", group: "Local" },
  { value: "review", label: "Review", description: "Send for review", group: "Remote" },
  { value: "locked", label: "Locked", disabled: true },
];
const content = (
  <>
    <SelectTrigger aria-label="Delivery">
      <SelectValue />
      <SelectIndicator />
    </SelectTrigger>
    <SelectContent>
      <SelectSearch />
      <SelectList />
      <SelectEmpty />
    </SelectContent>
  </>
);

test("Select uses its items for visible content and its native form carrier", () => {
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <Select id="delivery" name="delivery" defaultValue="review" items={items} required>
      {content}
    </Select>,
  );
  expect(html).toContain('data-slot="select-trigger"');
  expect(html).toContain('data-slot="select-content"');
  expect(html).toContain('data-slot="select-item-label"');
  expect(html).toContain('name="delivery"');
  expect(html).toContain('value="review"');
  expect(html).toContain("required");
  expect(html).toContain("Send for review");
});

test("controller respects cancellation, controlled ownership and disabled records", () => {
  const selected = signal<string | null>("draft");
  const controller = createSelectController();
  const seen: string[] = [];
  const view = mountComponent(
    <Select
      items={items}
      value={selected}
      controller={controller}
      onValueChange={(next, details) => {
        seen.push(`${next}:${details.reason}`);
        if (next === "review") details.cancel();
      }}
    >
      {content}
    </Select>,
  );
  expect(controller.setValue("review")).toBe(false);
  expect(controller.setValue("locked")).toBe(false);
  expect(controller.setValue("missing")).toBe(false);
  expect(controller.setValue("draft")).toBe(false);
  expect(controller.getValue()).toBe("draft");
  expect(seen).toEqual(["review:imperative"]);
  view.unmount();
  expect(controller.setValue("review")).toBe(false);
});

test("read-only Select keeps the value in the form and refuses edit and open requests", async () => {
  const selected = signal<string | null>("draft");
  const readOnly = signal(true);
  const controller = createSelectController();
  const proposals: (string | null)[] = [];
  const view = mountComponent(
    <form>
      <Select
        name="delivery"
        items={items}
        value={selected}
        controller={controller}
        readOnly={readOnly}
        required
        onValueChange={(next) => {
          proposals.push(next);
          selected.value = next;
        }}
      >
        <SelectTrigger>Delivery</SelectTrigger>
      </Select>
    </form>,
  );
  try {
    const form = view.host.querySelector("form")!;
    const trigger = form.querySelector("button")!;
    const native = form.querySelector("select")!;
    const win = form.ownerDocument.defaultView!;
    const formValue = () => new win.FormData(form).get("delivery");
    expect(trigger.disabled).toBe(false);
    expect(trigger.getAttribute("aria-disabled")).toBe("true");
    expect(trigger.hasAttribute("data-readonly")).toBe(true);
    expect(native.willValidate).toBe(false);
    expect(formValue()).toBe("draft");
    expect(controller.focus()).toBe(true);
    expect(controller.setValue("review")).toBe(false);
    expect(controller.setOpen(true)).toBe(false);
    const bridge = createAgentBridge({ root: view.host });
    const target = bridge.snapshot().find((node) => node.part === "select")!;
    await expect(
      bridge.act({ targetRef: target.ref, type: "setValue", value: "review" }),
    ).rejects.toThrow("refused");
    await expect(
      bridge.act({ targetRef: target.ref, type: "setOpen", value: true }),
    ).rejects.toThrow("refused");
    trigger.click();
    trigger.dispatchEvent(new win.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(controller.isOpen()).toBe(false);
    expect(proposals).toEqual([]);
    expect(await controller.open()).toEqual({
      reason: "imperative",
      source: "programmatic",
      value: "draft",
    });

    selected.value = "review";
    await Promise.resolve();
    expect(formValue()).toBe("review");
    selected.value = null;
    await Promise.resolve();
    expect(formValue()).toBeNull();
    expect(form.checkValidity()).toBe(true);
    readOnly.value = false;
    await Promise.resolve();
    expect(native.willValidate).toBe(true);
    expect(form.checkValidity()).toBe(false);
    expect(trigger.hasAttribute("aria-disabled")).toBe(false);
    expect(controller.setValue("draft")).toBe(true);
    await Promise.resolve();
    expect(formValue()).toBe("draft");
  } finally {
    view.unmount();
  }
});

test("read-only Select hides a controlled popup while its existing session stays with the owner", async () => {
  const open = signal(true);
  const readOnly = signal(false);
  const controller = createSelectController();
  const transitions: boolean[] = [];
  const view = mountComponent(
    <Select
      items={items}
      defaultValue="draft"
      open={open}
      readOnly={readOnly}
      controller={controller}
      onOpenChange={(next, details) => {
        transitions.push(next);
        details.cancel();
      }}
    >
      <SelectTrigger>Delivery</SelectTrigger>
    </Select>,
  );
  try {
    const trigger = view.host.querySelector("button")!;
    const session = controller.open();
    let settled = false;
    void session.then(() => (settled = true));
    readOnly.value = true;
    await Promise.resolve();
    expect(controller.isOpen()).toBe(false);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(transitions).toEqual([false]);
    expect(open.value).toBe(true);
    expect(await controller.open()).toEqual({
      reason: "imperative",
      source: "programmatic",
      value: "draft",
    });
    expect((await controller.open({ signal: AbortSignal.abort() })).reason).toBe("abort");
    expect(settled).toBe(false);

    readOnly.value = false;
    await Promise.resolve();
    expect(controller.isOpen()).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    open.value = false;
    expect((await session).reason).toBe("imperative");
  } finally {
    view.unmount();
  }
});

test("explicit SelectItem resolves labels from root items and does not invent missing data", () => {
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <Select items={items}>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectList>
          <SelectItem value="review">
            <SelectItemLabel />
          </SelectItem>
          <SelectItem value="missing">
            <SelectItemLabel />
          </SelectItem>
        </SelectList>
      </SelectContent>
    </Select>,
  );
  expect(html).toContain(">Review</span>");
  expect(html).toMatch(/role="option"[^>]*aria-disabled="true"[^>]*disabled[^>]*hidden/);
});

test("empty string is a real choice, distinct from an unselected null", () => {
  const controller = createSelectController();
  const view = mountComponent(
    <form>
      <Select
        name="model"
        required
        items={[
          { value: "", label: "Default model" },
          { value: "named", label: "Named" },
        ]}
        controller={controller}
      >
        {content}
      </Select>
    </form>,
  );
  const carrier = view.host.querySelector<HTMLSelectElement>('select[aria-hidden="true"]')!;
  expect(carrier.checkValidity()).toBe(false);
  expect(controller.setValue("")).toBe(true);
  expect(controller.getValue()).toBe("");
  expect(carrier.checkValidity()).toBe(true);
  const form = view.host.querySelector("form")!;
  expect(new form.ownerDocument.defaultView!.FormData(form).get("model")).toBe("");
  view.unmount();
});

test("duplicate data cannot be selected and resolves when items change", async () => {
  const rows = signal([
    { value: "same", label: "First" },
    { value: "same", label: "Second" },
  ]);
  const controller = createSelectController();
  const view = mountComponent(
    <Select items={rows} controller={controller}>
      {content}
    </Select>,
  );
  expect(controller.setValue("same")).toBe(false);
  rows.value = [{ value: "same", label: "Only" }];
  await Promise.resolve();
  expect(controller.setValue("same")).toBe(true);
  expect(controller.getValue()).toBe("same");
  view.unmount();
});

test("declared agent selection uses the same cancellable value path", async () => {
  const changes: string[] = [];
  const view = mountComponent(
    <Select
      items={items}
      defaultValue="draft"
      onValueChange={(next, details) => {
        changes.push(`${next}:${details.source}`);
        details.cancel();
      }}
    >
      {content}
    </Select>,
  );
  const bridge = createAgentBridge({ root: view.host });
  const target = bridge.snapshot().find((node) => node.part === "select")!;
  expect(target.actions).toContain("setValue");
  await expect(
    bridge.act({ targetRef: target.ref, type: "setValue", value: "review" }),
  ).rejects.toThrow("refused");
  expect(changes).toEqual(["review:agent"]);
  await expect(bridge.act({ targetRef: target.ref, type: "click" })).rejects.toThrow("Unsupported");
  view.unmount();
});

test("a Field labels the actual trigger and authored trigger attributes win", () => {
  const web = createWebRenderer(createRuntime());
  const html = web.renderToHtml(
    <Field>
      <FieldLabel>Delivery</FieldLabel>
      <FieldDescription id="delivery-description">Help</FieldDescription>
      <FieldControl>
        <Select id="delivery" items={items} required>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectList />
          </SelectContent>
        </Select>
      </FieldControl>
    </Field>,
  );
  expect(html).toContain('<label for="delivery"');
  expect(html).toMatch(/<button[^>]*id="delivery"[^>]*aria-required="true"/);
  expect(html).toContain(
    'aria-describedby="delivery-description delivery-value delivery-validation"',
  );
  expect(html.match(/id="delivery"/g) ?? []).toHaveLength(1);
  const explicit = web.renderToHtml(
    <Select id="base" items={items} aria-invalid="true" aria-describedby="outer-help">
      <SelectTrigger id="author-trigger" aria-invalid="false" aria-describedby="author-help">
        <SelectValue id="author-value" />
      </SelectTrigger>
      <SelectContent id="author-panel">
        <SelectList id="author-list" />
      </SelectContent>
    </Select>,
  );
  expect(explicit).toMatch(/<button[^>]*id="author-trigger"/);
  expect(explicit).toContain('aria-invalid="false"');
  expect(explicit).toContain('aria-describedby="author-help author-value base-validation"');
  expect(explicit).toContain('aria-controls="author-list"');
  expect(explicit).toContain('aria-labelledby="author-trigger"');
});

test("labels and required state remain live without remounting the trigger", async () => {
  const labels = signal({ placeholder: "Pick one", search: "Find", empty: "No results" });
  const required = signal(false);
  const view = mountComponent(
    <Select items={items} labels={labels} required={required}>
      {content}
    </Select>,
  );
  const trigger = view.host.querySelector<HTMLButtonElement>('[data-slot="select-trigger"]')!;
  const search = view.host.querySelector<HTMLInputElement>('[data-slot="select-search"]')!;
  expect(trigger.textContent).toContain("Pick one");
  expect(search.placeholder).toBe("Find");
  labels.value = { placeholder: "Choose", search: "Search", empty: "Nothing" };
  required.value = true;
  await Promise.resolve();
  expect(view.host.querySelector('[data-slot="select-trigger"]')).toBe(trigger);
  expect(trigger.textContent).toContain("Choose");
  expect(trigger.getAttribute("aria-required")).toBe("true");
  expect(search.placeholder).toBe("Search");
  view.unmount();
});

test("a signal control id reaches the actual trigger and all its relationships", async () => {
  const id = signal("field-control");
  const view = mountComponent(
    <Select id={id} items={items}>
      {content}
    </Select>,
  );
  const trigger = view.host.querySelector<HTMLButtonElement>('[data-slot="select-trigger"]')!;
  const carrier = view.host.querySelector<HTMLSelectElement>('[data-slot="select-native"]')!;
  expect(trigger.id).toBe("field-control");
  expect(carrier.getAttribute("aria-labelledby")).toBe("field-control");
  id.value = "updated-control";
  await Promise.resolve();
  expect(trigger.id).toBe("updated-control");
  expect(carrier.getAttribute("aria-labelledby")).toBe("updated-control");
  expect(view.host.querySelectorAll("#updated-control")).toHaveLength(1);
  view.unmount();
});

test("search and explicit groups have accessible relationships in static output", () => {
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <Select id="delivery" items={items}>
      <SelectTrigger />
      <SelectContent>
        <SelectSearch />
        <SelectList>
          <SelectGroup>
            <SelectGroupLabel id="group-label">Local</SelectGroupLabel>
            <SelectItem value="draft" />
          </SelectGroup>
        </SelectList>
      </SelectContent>
    </Select>,
  );
  expect(html).toContain('aria-haspopup="dialog"');
  expect(html).toContain('role="dialog"');
  expect(html).toContain('role="group" aria-labelledby="group-label"');
});
