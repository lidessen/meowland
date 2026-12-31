import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import {
  Link,
  ResourceLink,
  ResourceLinkIcon,
  ResourceLinkTitle,
  ResourceLinkDetail,
  ResourceLinkCopy,
  ResourceLinkTrailing,
} from "../../../src";
import { createMeowtail } from "../../../src/registry";

test("an inline link is an anchor, not a whole-row resource reference", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const html = createWebRenderer(runtime).renderToHtml(
    <p>
      See the <Link href="https://example.com/docs">docs</Link>.
      <ResourceLink render={(part) => <a {...part} href="https://example.com/file" />}>
        <ResourceLinkIcon />
        <ResourceLinkCopy>
          <ResourceLinkTitle>{"File"}</ResourceLinkTitle>
          <ResourceLinkDetail>{"docs/file"}</ResourceLinkDetail>
        </ResourceLinkCopy>
        <ResourceLinkTrailing />
      </ResourceLink>
    </p>,
  );
  expect(html).toContain('href="https://example.com/docs"');
  expect(html).toContain('data-slot="link"');
  expect(html).toContain('data-slot="resource-link"');
  expect(html).not.toContain('data-slot="link" data-slot="resource-link');
});
