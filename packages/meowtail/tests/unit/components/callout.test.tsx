import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { Callout, CalloutBody, CalloutIcon, CalloutTitle } from "meowtail";
import { createMeowtail } from "meowtail/registry";
import { defineMeowtailTheme } from "meowtail/theme";

function renderer() {
  return createWebRenderer(createRuntime({ plugins: [createMeowtail()] }));
}

test("Callout renders a named static aside with decorative and rich document parts", () => {
  const html = renderer().renderToHtml(
    <Callout tone="danger">
      <CalloutIcon>!</CalloutIcon>
      <CalloutTitle id="reading-note" render={(props) => <h3 {...props} />}>
        Handling originals
      </CalloutTitle>
      <CalloutBody>
        <p>Keep the folder flat.</p>
        <ul>
          <li>
            <a href="#scans">Consult a scan</a>
          </li>
        </ul>
      </CalloutBody>
    </Callout>,
  );

  expect(html).toMatch(/^<aside[^>]*aria-labelledby="reading-note"/);
  expect(html).toContain('data-slot="callout"');
  expect(html).toContain('data-option-callout-tone="danger"');
  expect(html).toMatch(/<h3[^>]*id="reading-note"[^>]*data-slot="callout-title"/);
  expect(html).toMatch(/<span[^>]*aria-hidden="true"[^>]*data-slot="callout-icon"/);
  expect(html).toContain('data-slot="callout-body"');
  expect(html).toContain('<ul><li><a href="#scans">Consult a scan</a></li></ul>');
  expect(html).not.toMatch(/\b(?:role|aria-live|aria-atomic)=/);
});

test("Callout omits absent optional parts and generates a title reference when needed", () => {
  const web = renderer();
  const plain = web.renderToHtml(
    <Callout>
      <CalloutBody>Index cards are available at the desk.</CalloutBody>
    </Callout>,
  );
  expect(plain).toContain('data-option-callout-tone="note"');
  expect(plain).not.toMatch(/aria-labelledby|callout-title|callout-icon/);

  const titled = web.renderToHtml(
    <Callout>
      <CalloutTitle>Index cards</CalloutTitle>
      <CalloutBody>Ask at the desk.</CalloutBody>
    </Callout>,
  );
  const titleId = /<strong[^>]*id="([^"]+)"/.exec(titled)?.[1];
  expect(titleId).toBeTruthy();
  expect(titled).toContain(`aria-labelledby="${titleId}"`);
});

test("Callout updates a tone signal without recreating its root or body", async () => {
  const dom = new Window();
  const existingDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
  Object.defineProperty(globalThis, "document", { configurable: true, value: dom.document });
  const host = document.createElement("div");
  const tone = signal<"tip" | "warning" | undefined>("tip");
  let setups = 0;
  const mounted = renderer().render(
    <Callout
      tone={tone}
      render={(props) => {
        setups++;
        return <aside {...props} />;
      }}
    >
      <CalloutBody>Keep a copy.</CalloutBody>
    </Callout>,
    host,
  );
  try {
    const root = host.querySelector("aside");
    const body = host.querySelector('[data-slot="callout-body"]');
    expect(root?.getAttribute("data-option-callout-tone")).toBe("tip");

    tone.value = "warning";
    await Promise.resolve();
    expect(root?.getAttribute("data-option-callout-tone")).toBe("warning");
    tone.value = undefined;
    await Promise.resolve();
    expect(root?.getAttribute("data-option-callout-tone")).toBe("note");
    expect(host.querySelector("aside")).toBe(root);
    expect(host.querySelector('[data-slot="callout-body"]')).toBe(body);
    expect(setups).toBe(1);
  } finally {
    mounted.unmount();
    if (existingDocument) Object.defineProperty(globalThis, "document", existingDocument);
    else Reflect.deleteProperty(globalThis, "document");
    await dom.happyDOM.close();
  }
});

test("the standard theme includes the Callout surface, parts, and tone rules", () => {
  const { cssText } = defineMeowtailTheme();
  expect(cssText).toContain('[data-slot="callout"]');
  expect(cssText).toContain('[data-slot="callout-body"]');
  expect(cssText).toContain('[data-slot="callout-icon"]');
  expect(cssText).toContain('[data-slot="callout-title"]');
  for (const tone of ["tip", "warning", "danger"]) {
    expect(cssText).toContain(`[data-option-callout-tone="${tone}"]`);
  }
});
