import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { Field, SearchInput, installMeowtail, meowtailComponents } from "../../../src/index";

test("SearchInput keeps native input semantics and Field associations without a runtime visual plugin", () => {
  const runtime = createRuntime();
  installMeowtail({ components: meowtailComponents }, runtime);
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
    <Field label="Search" htmlFor="query" description="Local results" error="Invalid query">
      <SearchInput
        id="query"
        label="Search"
        name="q"
        value="Theme"
        disabled
        readOnly
        onInput={onInput}
      />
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
    "aria-invalid": "true",
    "aria-describedby": "query-description query-error",
  });
  expect(html).toContain('data-slot="search-input"');
  expect(html).toContain('data-slot="search-input-control"');
});
