import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import {
  Item,
  ItemTitle,
  ItemContent,
  ItemTrailing,
  ItemDescription,
} from "../../../src/components/item";

test("item preserves native control semantics and consumer navigation attributes", () => {
  const web = createWebRenderer(createRuntime());
  const html = web.renderToHtml(
    <Item
      disabled
      selected
      data-source="source-1"
      aria-expanded="false"
      render={(part) => <button {...part} type="button" />}
    >
      <ItemContent>
        <ItemTitle>{"File"}</ItemTitle>
        <ItemDescription>{"path/to/file"}</ItemDescription>
      </ItemContent>
      <ItemTrailing>{"L1–4"}</ItemTrailing>
    </Item>,
  );
  expect(html).toContain("<button");
  expect(html).toContain('type="button"');
  expect(html).toContain("disabled");
  expect(html).toContain('data-source="source-1"');
  expect(html).toContain('aria-expanded="false"');
  expect(html).toContain('data-selected=""');
  expect(html).toContain("path/to/file");
  expect(
    web.renderToHtml(
      <Item>
        <ItemContent>
          <ItemTitle>{"Static"}</ItemTitle>
        </ItemContent>
      </Item>,
    ),
  ).not.toContain("<button");
});

test("an item projected to a link marks the current destination", () => {
  const web = createWebRenderer(createRuntime());
  const current = web.renderToHtml(
    <Item render={(part) => <a {...part} href="/tasks/t-1" />} current>
      <ItemContent>
        <ItemTitle>{"Ship"}</ItemTitle>
      </ItemContent>
      <ItemTrailing>{"3m"}</ItemTrailing>
    </Item>,
  );
  expect(current).toMatch(/<a[^>]*href="\/tasks\/t-1"/);
  expect(current).toContain('aria-current="page"');
  expect(current).not.toContain("<button");
  expect(current).not.toContain('type="button"');
  const other = web.renderToHtml(
    <Item render={(part) => <a {...part} href="/tasks/t-2" />}>
      <ItemContent>
        <ItemTitle>{"Review"}</ItemTitle>
      </ItemContent>
    </Item>,
  );
  expect(other).not.toContain("aria-current");
  expect(
    web.renderToHtml(
      <Item selected render={(part) => <button {...part} type="button" />}>
        <ItemContent>
          <ItemTitle>{"Choice"}</ItemTitle>
        </ItemContent>
      </Item>,
    ),
  ).not.toContain("aria-current");
});
