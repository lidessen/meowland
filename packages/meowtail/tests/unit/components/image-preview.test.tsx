import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { ImagePreview } from "../../../src/components/image-preview";

test("image preview is a passive image with localized loading and failure labels", () => {
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <ImagePreview
      labels={{ loading: "Loading", failed: "Cannot display" }}
      src="/authorized-image"
      alt="Sample"
    />,
  );
  expect(html).toContain('src="/authorized-image"');
  expect(html).toContain('alt="Sample"');
  expect(html).toContain('data-image-state="loading"');
  expect(html).toContain('role="status"');
  expect(html).toContain("Loading");
  expect(html).not.toContain("<button");
  expect(html).not.toContain("<a ");
});
