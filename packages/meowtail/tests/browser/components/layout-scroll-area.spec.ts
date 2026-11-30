import { expect, test } from "@playwright/test";
import { resolve } from "node:path";

const bundle = Bun.build({
  entrypoints: [resolve(import.meta.dir, "layout-scroll-area.fixture.tsx")],
  target: "browser",
  format: "iife",
});
async function mount(page: import("@playwright/test").Page) {
  const result = await bundle;
  expect(result.success).toBe(true);
  await page.setContent('<div id="host"></div>');
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.stack ?? error.message));
  await page.addScriptTag({ content: await result.outputs[0]!.text() });
  expect(errors).toEqual([]);
}

test("PageFrame changes scroll owner without replacing the body or child and restores host styles", async ({
  page,
}) => {
  await mount(page);
  const body = page.locator('[data-slot="page-frame-body"]');
  const child = page.locator("#frame-child");
  const originalBody = await body.elementHandle();
  const originalChild = await child.elementHandle();
  await expect(body).toHaveCSS("overflow-y", "hidden");
  await expect(body).not.toHaveAttribute("data-at-y-start", "");
  await body.evaluate((element: HTMLElement) => {
    element.style.setProperty("--scroll-area-progress-y", "0.4", "important");
    element.setAttribute("data-at-y-end", "host-value");
  });
  await page.evaluate(() => {
    (window as any).owner.value = "layout";
  });
  await expect(body).toHaveCSS("overflow-y", "auto");
  await expect(body).toHaveAttribute("data-at-y-start", "");
  await child.evaluate((element: HTMLElement) => {
    element.style.height = "500px";
  });
  await expect(body).not.toHaveAttribute("data-at-y-end", "");
  await body.evaluate((element) => {
    const extra = document.createElement("div");
    extra.style.height = "40px";
    extra.textContent = "Appended content";
    element.append(extra);
  });
  await expect
    .poll(() =>
      body.evaluate((element: HTMLElement) =>
        Number.parseFloat(element.style.getPropertyValue("--scroll-area-overflow-y-end")),
      ),
    )
    .toBeGreaterThan(300);
  await body.evaluate((element) => {
    element.scrollTop = 80;
  });
  await expect(body).not.toHaveAttribute("data-at-y-start", "");
  await expect
    .poll(() =>
      body.evaluate((element: HTMLElement) =>
        element.style.getPropertyValue("--scroll-area-overflow-y-start"),
      ),
    )
    .toBe("80px");
  await page.evaluate(() => {
    (window as any).owner.value = "content";
  });
  await expect(body).toHaveCSS("overflow-y", "hidden");
  await expect(body).not.toHaveAttribute("data-at-y-start", "");
  await expect(body).toHaveAttribute("data-at-y-end", "host-value");
  expect(
    await body.evaluate((element: HTMLElement) => [
      element.style.getPropertyValue("--scroll-area-progress-y"),
      element.style.getPropertyPriority("--scroll-area-progress-y"),
    ]),
  ).toEqual(["0.4", "important"]);
  expect(await originalBody!.evaluate((element) => element.isConnected)).toBe(true);
  expect(
    await originalChild!.evaluate((element) => element.parentElement?.getAttribute("data-slot")),
  ).toBe("page-frame-body");
});

test("RegionLayout retains its returned roots and tracks dynamic content in document and ShadowRoot", async ({
  page,
}) => {
  await mount(page);
  const roots = await page.evaluate(() => {
    const normal = (window as any).regions.regions;
    const shadow = (window as any).shadow.regions;
    for (const root of [normal.layout, shadow.layout]) {
      const child = document.createElement("div");
      child.style.cssText = "height:500px;flex-shrink:0";
      child.textContent = "Long region";
      root.append(child);
    }
    return {
      normal: normal.layout.getAttribute("data-slot"),
      content: normal.content.getAttribute("data-scroll-owner"),
      shadow: shadow.layout.getRootNode() instanceof ShadowRoot,
    };
  });
  expect(roots).toEqual({ normal: "region-layout-content", content: "content", shadow: true });
  await expect
    .poll(() =>
      page.evaluate(() => (window as any).regions.regions.layout.hasAttribute("data-at-y-end")),
    )
    .toBe(false);
  await expect
    .poll(() =>
      page.evaluate(() => (window as any).shadow.regions.layout.hasAttribute("data-at-y-end")),
    )
    .toBe(false);
  expect(
    await page.evaluate(() =>
      (window as any).regions.regions.content.hasAttribute("data-at-y-start"),
    ),
  ).toBe(false);
  await page.evaluate(() => {
    (window as any).regions.regions.layout.scrollTop = 50;
    (window as any).shadow.regions.layout.scrollTop = 50;
  });
  await expect
    .poll(() =>
      page.evaluate(() =>
        (window as any).regions.regions.layout.style.getPropertyValue(
          "--scroll-area-overflow-y-start",
        ),
      ),
    )
    .toBe("50px");
  await expect
    .poll(() =>
      page.evaluate(() =>
        (window as any).shadow.regions.layout.style.getPropertyValue(
          "--scroll-area-overflow-y-start",
        ),
      ),
    )
    .toBe("50px");
  const cleanup = await page.evaluate(() => {
    const root = (window as any).regions.regions.layout as HTMLElement;
    (window as any).regions.dispose();
    return {
      connected: root.isConnected,
      marker: root.hasAttribute("data-at-y-start"),
      inline: root.style.getPropertyValue("--scroll-area-progress-y"),
    };
  });
  expect(cleanup).toEqual({ connected: false, marker: false, inline: "" });
});
