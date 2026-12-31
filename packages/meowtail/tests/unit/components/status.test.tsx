import { expect, test } from "bun:test";
import { h, defaultRuntime } from "meowjsx";
import { renderToHtml } from "meowjsx/web";
import { Status } from "../../../src";
import { createMeowtail } from "../../../src/registry";

defaultRuntime.use(createMeowtail());

test("status presents its label with a decorative marker", () => {
  const html = renderToHtml(<Status status="returned">Execution returned</Status>);
  expect(html).toContain("Execution returned");
  expect(html).toMatch(/<span[^>]*aria-hidden="true"[^>]*>/);
});
