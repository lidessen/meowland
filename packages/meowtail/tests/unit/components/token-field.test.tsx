import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { TokenField, createMeowtail } from "../../../src/index";

function html(view: unknown) {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  return createWebRenderer(runtime).renderToHtml(view as never);
}

test("tokens are a labelled list with one tab stop, named removals and submitted values", () => {
  const output = html(
    <TokenField
      id="to"
      name="to"
      labels={{ list: "Recipients" }}
      value={["ada", "x value"]}
      items={[
        { value: "ada", label: "Ada Lovelace" },
        { value: "x value", label: "x@example", invalid: true },
      ]}
    />,
  );
  expect(output).toContain('role="list" aria-label="Recipients"');
  expect(output).toContain('aria-label="Remove Ada Lovelace"');
  // The last token, nearest the draft, holds the single tab stop.
  expect(output.match(/tabindex="0"/g)).toHaveLength(1);
  expect(output).toMatch(/tabindex="0"[^>]*aria-label="Remove x@example"/);
  // Invalid state is part of the token's description, not aria-invalid on a button.
  const description = output.match(/aria-describedby="([^"\s]+)"/)?.[1];
  expect(description).toBeDefined();
  expect(output).toContain(`id="${description}"`);
  expect(output).toMatch(/<li data-invalid(?:\s|>)/);
  expect(output).not.toMatch(/<button[^>]*aria-invalid/);
  expect(output).toContain('<input type="hidden" name="to" value="ada">');
  expect(output).toContain('<input type="hidden" name="to" value="x value">');
  expect(output).toMatch(/<input [^>]*id="to"/);
});
