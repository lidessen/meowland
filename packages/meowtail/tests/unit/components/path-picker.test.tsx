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
  createMeowtail,
  type PathPickerProps,
} from "../../../src/index";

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
