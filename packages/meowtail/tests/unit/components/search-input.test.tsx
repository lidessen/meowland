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
          label="Search"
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
    "aria-label": "Search",
  });
  expect(html).toContain('data-slot="search-input"');
  expect(html).toContain('data-slot="search-input-control"');
  expect(html).toContain('aria-invalid="true"');
  expect(html).toContain('aria-describedby="query-description query-error"');
});
