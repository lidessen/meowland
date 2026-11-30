import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import * as publicComponents from "../../../src/index";
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldLabel,
  NativeSelect,
  createMeowtail,
} from "../../../src/index";

test("the native selector has one public name during the family migration", () => {
  expect(publicComponents.NativeSelect).toBe(NativeSelect);
  expect(publicComponents.Select).toBeDefined();
  expect("ChoiceSelect" in publicComponents).toBe(false);
});

test("NativeSelect preserves native form semantics and change callback without a runtime visual plugin", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const onChange = (_event: Event) => {};
  let handler: unknown;
  runtime.use({
    render({ vnode }, next) {
      if (vnode.type === "select") handler = vnode.props.onChange;
      return next(vnode);
    },
  });
  const web = createWebRenderer(runtime);
  const view = (
    <Field>
      <FieldLabel>Delivery method</FieldLabel>
      <FieldDescription id="delivery-description">Review first</FieldDescription>
      <FieldControl>
        <NativeSelect
          id="delivery"
          name="delivery"
          value="review"
          required
          disabled
          onChange={onChange}
        >
          <option value="draft">Draft</option>
          <option value="review">Review</option>
        </NativeSelect>
      </FieldControl>
    </Field>
  );
  const html = web.renderToHtml(view);
  expect(handler).toBe(onChange);
  expect(html).toContain('name="delivery"');
  expect(html).toContain('value="review"');
  expect(html).toContain("required disabled");
  expect(html).toContain('aria-describedby="delivery-description"');
  expect(html).toContain('data-slot="native-select"');
});
