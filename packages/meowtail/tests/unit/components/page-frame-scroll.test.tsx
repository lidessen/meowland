import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { createMeowtail } from "../../../src/registry/factory";
import { PageFrame } from "../../../src/components/page-frame";

test("PageFrame server output keeps its body and host content as direct children", () => {
  const runtime = createRuntime({ plugins: [createMeowtail()] });
  const html = createWebRenderer(runtime).renderToHtml(
    <PageFrame scrollOwner="layout" header={<h1>Heading</h1>} footer={<button>Action</button>}>
      <article>Content</article>
    </PageFrame>,
  );
  expect(html).toContain('data-slot="page-frame-body"><article>Content</article></div>');
  expect(html).not.toContain("data-at-y-start");
  expect(html).not.toContain("--scroll-area-");
});
