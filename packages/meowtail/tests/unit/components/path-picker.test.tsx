import { expect, test } from "bun:test";
import { createRuntime, h, type Props } from "meowjsx";
import { signal, unwrap } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldLabel,
  PathPicker,
  createPathPickerController,
  type PathPickerProps,
} from "../../../src";
import { createMeowtail } from "../../../src/registry";
import { createAgentBridge } from "../../../src/agent/bridge";
import { mountComponent } from "./mount";

function fixture(options: Partial<PathPickerProps> = {}) {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  let input: Props = {};
  let button: Props = {};
  let status: unknown;
  runtime.use({
    render({ vnode }, next) {
      if (vnode.type === "input") input = vnode.props;
      if (vnode.type === "button") button = vnode.props;
      if (vnode.props.role === "status")
        status = Array.isArray(vnode.props.children)
          ? vnode.props.children[0]
          : vnode.props.children;
      return next(vnode);
    },
  });
  const value = signal("/original");
  const html = createWebRenderer(runtime).renderToHtml(
    <Field>
      <FieldLabel>Directory</FieldLabel>
      <FieldDescription id="directory-description">Local path</FieldDescription>
      <FieldControl>
        <PathPicker
          id="directory"
          aria-label="Directory"
          value={value}
          onValueChange={(next) => {
            value.value = next;
          }}
          {...options}
        />
      </FieldControl>
    </Field>,
  );
  return { input, button, html, value, status };
}

test("manual path editing retains Field associations without a chooser", () => {
  const view = fixture();
  expect(view.html).not.toContain("<button");
  expect(unwrap(view.input["aria-describedby"])).toBe(
    "directory-description directory-picker-status",
  );
  const input = new Event("input");
  Object.defineProperty(input, "currentTarget", { value: { value: "/manual" } });
  (view.input.onInput as (event: Event) => void)(input);
  expect(view.value.value).toBe("/manual");
});

test("controller asks the owner through the cancelable change path", () => {
  const value = signal("/original");
  const readOnly = signal(false);
  const controller = createPathPickerController();
  const changes: string[] = [];
  const view = mountComponent(
    <PathPicker
      aria-label="Directory"
      value={value}
      readOnly={readOnly}
      controller={controller}
      onValueChange={(next, details) => {
        changes.push(`${next}:${details.reason}:${details.source}`);
        if (next === "/blocked") details.cancel();
        else value.value = next;
      }}
    />,
  );
  try {
    expect(controller.getValue()).toBe("/original");
    expect(controller.setValue("/original")).toBe(false);
    expect(controller.setValue("/blocked")).toBe(false);
    expect(controller.getValue()).toBe("/original");
    expect(controller.setValue("/next")).toBe(true);
    expect(controller.getValue()).toBe("/next");
    expect(controller.focus()).toBe(true);
    expect(controller.focus()).toBe(false);
    readOnly.value = true;
    expect(controller.setValue("/locked")).toBe(false);
    expect(changes).toEqual(["/blocked:imperative:programmatic", "/next:imperative:programmatic"]);
  } finally {
    view.unmount();
  }
  expect(controller.setValue("/after")).toBe(false);
  expect(controller.focus()).toBe(false);
});

test("a chosen path and an agent edit report their reason and source", async () => {
  const value = signal("/original");
  const changes: string[] = [];
  const view = mountComponent(
    <PathPicker
      aria-label="Directory"
      value={value}
      onChoose={async () => "/chosen"}
      onValueChange={(next, details) => {
        changes.push(`${next}:${details.reason}:${details.source}`);
        value.value = next;
      }}
    />,
  );
  try {
    view.host.querySelector<HTMLButtonElement>("button")!.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    const bridge = createAgentBridge({ root: view.host, authorize: () => true });
    const input = bridge.query({ part: "input" })[0]!;
    await bridge.act({ targetRef: input.ref, type: "setValue", value: "/agent" });
    expect(changes).toEqual(["/chosen:action-press:virtual", "/agent:imperative:agent"]);
  } finally {
    view.unmount();
  }
});
