import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { Link, ResourceLink, installMeowtail, meowtailComponents } from "../../../src/index";

test("an inline link is an anchor, not a whole-row resource reference", () => {
  const runtime = createRuntime();
  installMeowtail({ components: meowtailComponents }, runtime);
  const html = createWebRenderer(runtime).renderToHtml(
    <p>
      See the <Link href="https://example.com/docs">docs</Link>.
      <ResourceLink href="https://example.com/file" title="File" detail="docs/file" />
    </p>,
  );
  expect(html).toContain('href="https://example.com/docs"');
  expect(html).toContain('data-slot="link"');
  expect(html).toContain('data-slot="resource-link"');
  expect(html).not.toContain('data-slot="link" data-slot="resource-link');
});
