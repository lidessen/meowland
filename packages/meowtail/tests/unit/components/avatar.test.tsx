import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { Avatar, initialsFromName } from "../../../src";
import { createMeowtail } from "../../../src/registry";

function html(view: unknown) {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  return createWebRenderer(runtime).renderToHtml(view as never);
}

test("initials use the first letters of one or two names", () => {
  expect(initialsFromName("Ada Lovelace")).toBe("AL");
  expect(initialsFromName("Grace")).toBe("GR");
  expect(initialsFromName("  ")).toBe("?");
});

test("avatar names the figure and keeps initials when no image is supplied", () => {
  const output = html(<Avatar name="Ada Lovelace" />);
  expect(output).toContain('role="img"');
  expect(output).toContain('aria-label="Ada Lovelace"');
  expect(output).toContain('data-slot="avatar-initials">AL');
  expect(output).not.toContain("<img");
});

test("an image is decorative on top of the named figure", () => {
  const output = html(<Avatar name="Ada Lovelace" src="/ada.png" size="small" />);
  expect(output).toContain('src="/ada.png"');
  expect(output).toContain('data-option-avatar-size="small"');
  expect(output).toContain('data-slot="avatar-image"');
});

test("alt names the figure or marks it decorative", () => {
  const named = html(<Avatar name="Ada Lovelace" alt="Portrait" />);
  expect(named).toContain('role="img"');
  expect(named).toContain('aria-label="Portrait"');
  const decorative = html(<Avatar name="Ada Lovelace" alt="" />);
  expect(decorative).toContain('aria-hidden="true"');
  expect(decorative).not.toContain('role="img"');
  expect(decorative).not.toContain("aria-label=");
});

test("image visibility follows cached, failed and changed sources", async () => {
  const dom = new Window();
  Object.defineProperty(dom.HTMLImageElement.prototype, "complete", {
    get: () => true,
    configurable: true,
  });
  Object.defineProperty(dom.HTMLImageElement.prototype, "naturalWidth", {
    get: () => 32,
    configurable: true,
  });
  for (const key of ["document", "HTMLElement", "Element", "Node", "Event"]) {
    Object.defineProperty(globalThis, key, {
      value: (dom as unknown as Record<string, unknown>)[key],
      configurable: true,
    });
  }
  const src = signal<string | undefined>("/first.png");
  const host = document.createElement("div");
  document.body.append(host);
  const mounted = createWebRenderer(createRuntime()).render(
    <Avatar name="Ada Lovelace" src={src} />,
    host,
  );
  const image = host.querySelector('[data-slot="avatar-image"]') as HTMLImageElement;
  const settle = () => new Promise<void>((resolve) => setTimeout(() => queueMicrotask(resolve), 0));
  await settle();
  expect(image.hidden).toBe(false);

  Object.defineProperty(image, "naturalWidth", { value: 0, configurable: true });
  image.dispatchEvent(new Event("error"));
  await settle();
  expect(image.hidden).toBe(true);

  Object.defineProperty(image, "naturalWidth", { value: 32, configurable: true });
  image.dispatchEvent(new Event("load"));
  await settle();
  expect(image.hidden).toBe(false);

  Object.defineProperty(image, "complete", { value: false, configurable: true });
  src.value = "/second.png";
  await settle();
  expect(image.hidden).toBe(true);

  Object.defineProperty(image, "complete", { value: true, configurable: true });
  image.dispatchEvent(new Event("load"));
  await settle();
  expect(image.hidden).toBe(false);

  src.value = undefined;
  await settle();
  expect(image.hidden).toBe(true);
  mounted.unmount();
  host.remove();
  dom.close();
});
