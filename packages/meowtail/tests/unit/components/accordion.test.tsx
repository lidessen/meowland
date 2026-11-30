import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import {
  Accordion,
  AccordionContent,
  AccordionIndicator,
  AccordionItem,
  AccordionTrigger,
  createAccordionController,
  type AccordionValue,
} from "../../../src/index";
import { mountComponent } from "./mount";

const sections = () => [
  <AccordionItem value="general">
    <AccordionTrigger>
      <AccordionIndicator />
      General
    </AccordionTrigger>
    <AccordionContent>
      <p>Language</p>
    </AccordionContent>
  </AccordionItem>,
  <AccordionItem value="privacy">
    <AccordionTrigger>
      <AccordionIndicator />
      Privacy
    </AccordionTrigger>
    <AccordionContent>
      <p>Logs</p>
    </AccordionContent>
  </AccordionItem>,
];

test("Accordion statically renders grouped native details with a default selection", () => {
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <Accordion id="settings" aria-label="Settings" defaultValue="general">
      {sections()}
    </Accordion>,
  );
  expect(html).toContain('aria-label="Settings"');
  expect(html).toContain('data-slot="accordion"');
  expect(html).toContain('data-slot="accordion-trigger"');
  expect(html.match(/name="settings-items"/g)).toHaveLength(2);
  expect(html.match(/<details[^>]+\bopen(?=\s|>)/g)).toHaveLength(1);
  expect(html).toContain("General");
  expect(html).toContain("Privacy");
});

test("single mode uses null for a cleared choice and a controlled owner can reject changes", async () => {
  const value = signal<AccordionValue>("general");
  const changes: Array<[AccordionValue, string]> = [];
  const controller = createAccordionController();
  const view = mountComponent(
    <Accordion
      value={value}
      controller={controller}
      onValueChange={(next, details) => {
        changes.push([next, details.reason]);
        if (next === "privacy") {
          details.cancel();
          return;
        }
        value.value = next;
      }}
    >
      {sections()}
    </Accordion>,
  );
  try {
    const items = view.host.querySelectorAll("details");
    expect(items[0]!.open).toBe(true);
    expect(controller.toggle("privacy")).toBe(false);
    expect(controller.getValue()).toBe("general");
    expect(controller.toggle("general")).toBe(true);
    await Promise.resolve();
    expect(items[0]!.open).toBe(false);
    expect(changes).toEqual([
      ["privacy", "imperative"],
      [null, "imperative"],
    ]);
  } finally {
    view.unmount();
  }
  expect(controller.toggle("general")).toBe(false);
});

test("multiple mode keeps native items mounted and reports its next list", async () => {
  const seen: AccordionValue[] = [];
  const view = mountComponent(
    <Accordion mode="multiple" defaultValue={["general"]} onValueChange={(next) => seen.push(next)}>
      {sections()}
    </Accordion>,
  );
  try {
    [...view.host.querySelectorAll("summary")][1]!.click();
    await Promise.resolve();
    expect(seen).toEqual([["general", "privacy"]]);
    expect([...view.host.querySelectorAll("details")].every((item) => item.open)).toBe(true);
  } finally {
    view.unmount();
  }
});
