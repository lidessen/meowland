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
  createMeowtail,
} from "../../../src/index";

test("SearchInput keeps native input semantics and Field associations without a runtime visual plugin", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const onInput = (_event: Event) => {};
  let inputProps: Record<string, unknown> | undefined;
  runtime.use({
    render({ vnode }, next) {
      if (vnode.type === "input") inputProps = vnode.props;
      return next(vnode);
    },
  });
  const web = createWebRenderer(runtime);
  const view = (
    <Field>
      <FieldLabel>Search</FieldLabel>
      <FieldDescription id="query-description">Local results</FieldDescription>
      <FieldControl>
        <SearchInput
          id="query"

          name="q"
          value="Theme"
          disabled
          readOnly
          onInput={onInput}
        />
      </FieldControl>
      <FieldError id="query-error">Invalid query</FieldError>
    </Field>
  );
  const html = web.renderToHtml(view);
  expect(inputProps).toMatchObject({
    id: "query",
    name: "q",
    value: "Theme",
    disabled: true,
    readOnly: true,
    onInput,
    type: "search",
  });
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
