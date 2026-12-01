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
  NativeSelectOption,
  createMeowtail,
} from "../../../src/index";

test("the native selector has one public name during the family migration", () => {
  expect(publicComponents.NativeSelect).toBe(NativeSelect);
  expect(publicComponents.Select).toBeDefined();
  expect("ChoiceSelect" in publicComponents).toBe(false);
});

test("NativeSelect renders the chosen native option and Field wiring without a visual plugin", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const web = createWebRenderer(runtime);
  const view = (
    <Field>
      <FieldLabel>Delivery method</FieldLabel>
      <FieldDescription id="delivery-description">Review first</FieldDescription>
      <FieldControl>
        <NativeSelect id="delivery" name="delivery" value="review" required disabled>
          <NativeSelectOption value="draft">Draft</NativeSelectOption>
          <NativeSelectOption value="review">Review</NativeSelectOption>
        </NativeSelect>
      </FieldControl>
    </Field>
  );
  const html = web.renderToHtml(view);
  expect(html).toContain('name="delivery"');
  expect(html).not.toMatch(/<select[^>]*\bvalue=/);
  expect(html).toMatch(/<option[^>]*value="review"[^>]* selected\b/);
  expect(html).toMatch(/<select[^>]*\brequired\b/);
  expect(html).toMatch(/<select[^>]*\bdisabled\b/);
  expect(html).toContain('aria-describedby="delivery-description"');
  expect(html).toContain('data-slot="native-select"');
});
