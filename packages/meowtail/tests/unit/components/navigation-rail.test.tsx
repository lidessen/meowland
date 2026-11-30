import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h } from "meowjsx";
import { mapSignal, signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { createMeowtail } from "../../../src/registry/factory";
import {
  NavigationRail,
  NavigationRailDrawer,
  NavigationRailItem,
  NavigationRailItemIcon,
  NavigationRailItemLabel,
  NavigationRailSection,
  NavigationRailSectionLabel,
} from "../../../src/components/navigation-rail";

const dom = new Window();
for (const key of ["document", "HTMLElement", "Element", "Node"])
  Object.defineProperty(globalThis, key, {
    value: (dom as unknown as Record<string, unknown>)[key],
    configurable: true,
    writable: true,
  });
function web() {
  return createWebRenderer(createRuntime({ plugins: [createMeowtail()] }));
}

test("live current and expanded state keep the native item and focus", async () => {
  const current = signal(false);
  const expanded = signal(false);
  const host = document.createElement("div");
  document.body.append(host);
  const mounted = web().render(
    <NavigationRail aria-label="Project" expanded={expanded}>
      <NavigationRailDrawer>
        <NavigationRailItem current={current}>
          <NavigationRailItemIcon>I</NavigationRailItemIcon>
          <NavigationRailItemLabel>Project</NavigationRailItemLabel>
        </NavigationRailItem>
      </NavigationRailDrawer>
    </NavigationRail>,
    host,
  );
  try {
    const item = host.querySelector("button")!;
    const drawer = host.querySelector('[data-slot="navigation-rail-drawer"]')!;
    expect(item.type).toBe("button");
    item.focus();
    current.value = true;
    expanded.value = true;
    await Promise.resolve();
    expect(item.getAttribute("aria-current")).toBe("page");
    expect(item.hasAttribute("data-current")).toBe(true);
    expect(item.hasAttribute("aria-selected")).toBe(false);
    expect(drawer.hasAttribute("data-open")).toBe(true);
    expect(host.querySelector("button")).toBe(item);
    expect(document.activeElement).toBe(item);
    current.value = false;
    expanded.value = false;
    await Promise.resolve();
    expect(item.hasAttribute("aria-current")).toBe(false);
    expect(item.hasAttribute("data-current")).toBe(false);
    expect(drawer.hasAttribute("data-open")).toBe(true);
    item.blur();
    await new Promise<void>((resolve) => dom.requestAnimationFrame(() => resolve()));
    await Promise.resolve();
    expect(drawer.hasAttribute("data-open")).toBe(false);
  } finally {
    mounted.unmount();
    host.remove();
  }
});

test("section labels wire author ids in static HTML and live mounts, and unregister on removal", async () => {
  const labelId = signal<string | undefined>("first-id");
  const show = signal(true);
  const node = (
    <NavigationRailSection>
      <NavigationRailItem>Before label</NavigationRailItem>
      {mapSignal(show, (visible) =>
        visible ? (
          <NavigationRailSectionLabel id={labelId}>Group</NavigationRailSectionLabel>
        ) : null,
      )}
    </NavigationRailSection>
  );
  const html = web().renderToHtml(node);
  expect(html).toContain('aria-labelledby="first-id"');
  expect(html).toContain('id="first-id"');
  const host = document.createElement("div");
  document.body.append(host);
  const mounted = web().render(node, host);
  try {
    await Promise.resolve();
    const group = host.querySelector('[role="group"]')!;
    expect(group.getAttribute("aria-labelledby")).toBe("first-id");
    labelId.value = "second-id";
    await Promise.resolve();
    expect(group.getAttribute("aria-labelledby")).toBe("second-id");
    expect(host.querySelector("#second-id")).not.toBeNull();
    show.value = false;
    await Promise.resolve();
    expect(group.hasAttribute("aria-labelledby")).toBe(false);
    show.value = true;
    await Promise.resolve();
    expect(group.getAttribute("aria-labelledby")).toBe("second-id");
  } finally {
    mounted.unmount();
    host.remove();
  }
});
