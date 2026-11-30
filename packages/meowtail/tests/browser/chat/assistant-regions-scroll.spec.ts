import { expect, test } from "@playwright/test";
import { resolve } from "node:path";

const bundle = Bun.build({
  entrypoints: [resolve(import.meta.dir, "assistant-regions-scroll.fixture.tsx")],
  target: "browser",
  format: "iife",
});
test("long history, activity and work details scroll independently and preserve focus", async ({
  page,
}) => {
  const result = await bundle;
  expect(result.success).toBe(true);
  await page.setContent('<div id="host"></div>');
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.stack ?? error.message));
  await page.addScriptTag({ content: await result.outputs[0]!.text() });
  expect(errors).toEqual([]);
  const history = page.locator('[data-slot="assistant-view-history"]');
  const activityBody = page.locator('[data-slot="assistant-view-activity-body"]');
  const detail = page.locator('[data-slot="assistant-view-work-detail"]');
  const transcript = page.locator('[data-slot="assistant-view-viewport"]');
  await expect.poll(() => transcript.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  const transcriptTop = await transcript.evaluate((element) => element.scrollTop);
  await page.getByRole("button", { name: "Your messages", exact: true }).click();
  await expect(history).toHaveAttribute("data-state", "open");
  await expect(history.locator("button").last()).toBeFocused();
  await expect
    .poll(() => history.evaluate((element) => element.scrollHeight - element.clientHeight))
    .toBeGreaterThan(0);
  await expect.poll(() => history.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await expect(history).not.toHaveAttribute("data-at-y-start", "");
  const inside = (index: "first" | "last") =>
    history.evaluate((element, which) => {
      const nodes = element.querySelectorAll("button");
      const bounds = element.getBoundingClientRect();
      const item = nodes[which === "first" ? 0 : nodes.length - 1]!.getBoundingClientRect();
      return item.top >= bounds.top && item.bottom <= bounds.bottom;
    }, index);
  await expect.poll(() => inside("last")).toBe(true);
  await history.evaluate((element) => {
    element.scrollTop = 0;
  });
  await expect.poll(() => inside("first")).toBe(true);
  expect(await transcript.evaluate((element) => element.scrollTop)).toBe(transcriptTop);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Your messages", exact: true })).toBeFocused();
  await page.getByRole("button", { name: "Activity", exact: true }).click();
  await expect(activityBody).toBeVisible();
  const panel = page.locator("[data-assistant-panel]");
  const panelTop = await panel.evaluate((element) => element.scrollTop);
  await expect
    .poll(() => activityBody.evaluate((element) => element.scrollHeight - element.clientHeight))
    .toBeGreaterThan(0);
  await activityBody.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await expect(activityBody).not.toHaveAttribute("data-at-y-start", "");
  expect(await panel.evaluate((element) => element.scrollTop)).toBe(panelTop);
  await page.getByRole("button", { name: /Review task/ }).click();
  await expect(detail).toBeVisible();
  await expect
    .poll(() => detail.evaluate((element) => element.scrollHeight - element.clientHeight))
    .toBeGreaterThan(0);
  await detail.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await expect(detail).not.toHaveAttribute("data-at-y-start", "");
  expect(await panel.evaluate((element) => element.scrollTop)).toBe(panelTop);
  await page.getByRole("button", { name: "Back to activity" }).click();
  await expect(page.getByRole("button", { name: /Review task/ })).toBeFocused();
  await page.getByRole("button", { name: "Close activity" }).click();
  await expect(page.getByRole("button", { name: "Activity", exact: true })).toBeFocused();
  const restored = await page.evaluate(() => {
    const parts = ["history", "activity-body", "work-detail"].map((part) =>
      document.querySelector<HTMLElement>(`[data-slot="assistant-view-${part}"]`)!,
    );
    (window as unknown as { disposeAssistant(): void }).disposeAssistant();
    return parts.map((element) => ({
      connected: element.isConnected,
      marker: element.hasAttribute("data-at-y-start"),
      value: element.style.getPropertyValue("--scroll-area-progress-y"),
    }));
  });
  expect(restored).toEqual(
    Array.from({ length: 3 }, () => ({ connected: false, marker: false, value: "" })),
  );
  expect(errors).toEqual([]);
});
