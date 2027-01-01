import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldLabel,
  SearchInput,
} from "../../../src";
import { createMeowtail } from "../../../src/registry";
import { defineMeowtailTheme } from "../../../src/theme";

test("SearchInput keeps native input semantics and Field associations without a runtime visual plugin", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const web = createWebRenderer(runtime);
  const view = (
    <Field>
      <FieldLabel>Search</FieldLabel>
      <FieldDescription id="query-description">Local results</FieldDescription>
      <FieldControl>
        <SearchInput id="query" name="q" value={"The\nme"} disabled readOnly required />
      </FieldControl>
      <FieldError id="query-error">Invalid query</FieldError>
    </Field>
  );
  const html = web.renderToHtml(view);
  const input = html.match(/<input [^>]+>/)?.[0] ?? "";
  for (const attribute of [
    'id="query"',
    'name="q"',
    'value="Theme"',
    'type="search"',
    "disabled",
    "readonly",
    "required",
    "data-disabled",
    "data-readonly",
    "data-required",
    "data-invalid",
  ])
    expect(input).toContain(attribute);
  expect(html).toContain('<label for="query" data-slot="field-label">Search</label>');
  expect(html).toContain('data-slot="search-input"');
  expect(html).toContain('data-slot="search-input-control"');
  expect(html).toContain('aria-invalid="true"');
  expect(html).toContain('aria-describedby="query-description query-error"');
});

test("SearchInput forwards author aria-labelledby to its native control", () => {
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <div>
      <span id="search-name">Find records</span>
      <SearchInput aria-labelledby="search-name" />
    </div>,
  );
  expect(html).toContain('aria-labelledby="search-name"');
  expect(html).not.toContain("aria-label=");
});

test("SearchInput root fills its flex container with border-box sizing", () => {
  const compact = defineMeowtailTheme().cssText.replace(/\s+/g, "");
  expect(compact).toContain(
    ':where([data-slot="search-input"],[data-meowcss-part~="search-input"]):where(:scope,*){box-sizing:border-box;display:flex;align-items:center;gap:var(--ui-space-group);width:100%;padding-inline:var(--ui-control-field-inset);}',
  );
});
