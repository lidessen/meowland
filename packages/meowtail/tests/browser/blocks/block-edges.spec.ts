import { expect, test, type Page } from "@playwright/test";
import { blockStoryId, blocks } from "../../../blocks/catalog";

const widths = [390, 768, 1280] as const;
const minimumGap = 8;

interface EdgeProblem {
  text: string;
  tag: string;
  left: number;
  top: number;
  right: number;
}

/**
 * Collects visible leaf text and form controls that sit closer than `gap` pixels to the left, top
 * or right edge of the viewport. Elements inside a horizontal scroll container, a dialog or a
 * popover layer are ignored, because they scroll or stack on their own. Elements in a vertical
 * scroll container skip the top check only.
 */
async function edgeProblems(page: Page, gap: number): Promise<EdgeProblem[]> {
  return page.evaluate((limit) => {
    const problems: EdgeProblem[] = [];
    const width = document.documentElement.clientWidth;
    const controls = "input, textarea, select, button, [role='textbox'], [contenteditable='true']";
    // A button with a label is measured by the label: a selected row or a filled button is a
    // surface that may reach the edge, its text may not. An icon-only button has no label, so its
    // own box is measured. Fields and selects are measured by their own box.
    const surface = (element: Element) =>
      !element.matches("button, [role='button']") || !element.textContent?.trim();
    const clips = (value: string) => value === "auto" || value === "scroll";
    // Content in a horizontal scroll container (a wide table) is ignored. Content in a vertical
    // one (a chat log, a scrolling page body) only skips the top check, because it scrolls under
    // the top edge but still sits beside the left and right edges.
    const exemption = (element: Element): "all" | "top" | "none" => {
      let result: "top" | "none" = "none";
      for (let node: Element | null = element; node; node = node.parentElement) {
        if (node === document.documentElement || node === document.body) break;
        if (node.matches("dialog, [role='dialog'], [popover]")) return "all";
        const style = getComputedStyle(node);
        if (clips(style.overflowX) && node.scrollWidth > node.clientWidth) return "all";
        if (clips(style.overflowY) && node.scrollHeight > node.clientHeight) result = "top";
      }
      return result;
    };
    const visible = (element: Element, rect: DOMRect) => {
      if (rect.width === 0 || rect.height === 0) return false;
      for (let node: Element | null = element; node; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") {
          return false;
        }
        // Visually hidden text (a clipped one-pixel box) is not on screen.
        if (
          style.clipPath !== "none" ||
          /rect\(0(px)?,? 0(px)?,? 0(px)?,? 0(px)?\)/.test(style.clip)
        ) {
          return false;
        }
      }
      return true;
    };
    // Text cut off by an ancestor that clips its overflow (an ellipsis line) is only visible
    // inside that ancestor, so the measured box is the part that is not cut off.
    const clipped = (element: Element, rect: DOMRect): DOMRect => {
      let left = rect.left;
      let right = rect.right;
      for (let node: Element | null = element; node; node = node.parentElement) {
        if (node === document.documentElement || node === document.body) break;
        const style = getComputedStyle(node);
        if (style.overflowX === "visible") continue;
        const box = node.getBoundingClientRect();
        left = Math.max(left, box.left);
        right = Math.min(right, box.right);
      }
      return new DOMRect(left, rect.top, Math.max(0, right - left), rect.height);
    };
    const check = (element: Element, measured: DOMRect, text: string) => {
      const rect = clipped(element, measured);
      if (!visible(element, rect)) return;
      const skip = exemption(element);
      if (skip === "all") return;
      const left = Math.round(rect.left * 10) / 10;
      const top = Math.round(rect.top * 10) / 10;
      const right = Math.round((width - rect.right) * 10) / 10;
      if (left < limit || (skip !== "top" && top < limit) || right < limit) {
        problems.push({
          text: text.slice(0, 40),
          tag: element.tagName.toLowerCase(),
          left,
          top,
          right,
        });
      }
    };
    // Form controls are measured by their own box.
    for (const element of document.querySelectorAll(controls)) {
      if (element instanceof HTMLInputElement && element.type === "hidden") continue;
      if (element.closest("[data-block-frame]") === null) continue;
      if (!surface(element)) continue;
      check(
        element,
        element.getBoundingClientRect(),
        element.textContent?.trim() || element.tagName,
      );
    }
    // Leaf text is measured by the range of its text nodes.
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent?.trim();
      const parent = node.parentElement;
      if (!text || !parent || !parent.closest("[data-block-frame]")) continue;
      if (parent.closest("script, style, noscript")) continue;
      // Text inside a field or a filled control is measured with that control's box.
      const control = parent.closest(controls);
      if (control && surface(control)) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      check(parent, range.getBoundingClientRect(), text);
    }
    return problems;
  }, gap);
}

for (const block of blocks) {
  test(`${block.name} keeps text and controls off the page edge in view mode`, async ({ page }) => {
    const failures: string[] = [];
    for (const width of widths) {
      await page.setViewportSize({
        width,
        height: Math.min(block.height, 900),
      });
      await page.goto(`/canvas.html?story=${blockStoryId(block.name)}&view=1&theme=standard`);
      await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
      await expect(page.locator("[data-block-frame]")).toBeVisible();
      for (const problem of await edgeProblems(page, minimumGap)) {
        failures.push(
          `${width}px ${problem.tag} "${problem.text}" gaps left ${problem.left}, top ${problem.top}, right ${problem.right}`,
        );
      }
    }
    expect(failures, `${block.name} content within ${minimumGap}px of the viewport edge`).toEqual(
      [],
    );
  });
}
