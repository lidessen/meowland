import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { createMeowtail } from "meowtail";
import { ListAndDetail } from "../../../registry/blocks/list-and-detail";

const dom = new Window();
for (const key of ["document", "HTMLElement", "Element", "Node", "MutationObserver"])
  Object.defineProperty(globalThis, key, {
    value: (dom as unknown as Record<string, unknown>)[key],
    configurable: true,
  });

test("the copied list-and-detail block updates metadata without replacing its existing fact", async () => {
  const metadata = signal([{ label: "First" }]);
  const host = document.createElement("div");
  document.body.append(host);
  const renderer = createWebRenderer(createRuntime({ plugins: [createMeowtail()] }));
  const mounted = renderer.render(
    <ListAndDetail
      searchLabel="Find"
      listLabel="List"
      groups={[]}
      detailTitle="Detail"
      metadata={metadata}
    />,
    host,
  );
  const first = host.querySelector('[data-slot="meta-row-item"]');
  expect(first?.textContent).toContain("First");
  metadata.value = [{ label: "Updated" }, { label: "Second" }];
  await Promise.resolve();
  expect(host.querySelector('[data-slot="meta-row-item"]')).toBe(first);
  expect(first?.textContent).toContain("Updated");
  expect(host.querySelectorAll('[data-slot="meta-row-item"]')).toHaveLength(2);
  mounted.unmount();
  host.remove();
});
