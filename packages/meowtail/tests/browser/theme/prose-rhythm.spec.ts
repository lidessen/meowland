import { expect, test, type Locator } from "@playwright/test";
import { uiTokens } from "meowtail/theme";

function measureRhythm(root: Locator) {
  return root.evaluate(
    (element, tokens) => {
      const style = getComputedStyle(element);
      const box = element.getBoundingClientRect();
      const blocks = Array.from(element.children);
      const rects = blocks.map((block) => block.getBoundingClientRect());
      return {
        display: style.display,
        tags: blocks.map((block) => block.tagName),
        leading:
          rects[0]!.top - box.top - parseFloat(style.borderTopWidth) - parseFloat(style.paddingTop),
        trailing:
          box.bottom -
          parseFloat(style.borderBottomWidth) -
          parseFloat(style.paddingBottom) -
          rects.at(-1)!.bottom,
        gaps: rects.slice(1).map((rect, i) => rect.top - rects[i]!.bottom),
        prose: parseFloat(style.getPropertyValue(tokens.prose)),
        section: parseFloat(style.getPropertyValue(tokens.section)),
      };
    },
    { prose: uiTokens.space.prose.name, section: uiTokens.space.section.name },
  );
}

for (const theme of ["standard", "journal", "ottr"]) {
  test(`prose and chat preserve reading rhythm in the ${theme} theme`, async ({ page }) => {
    await page.goto(`/canvas.html?story=prose-rhythm&theme=${theme}`);
    await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");

    const bubble = page.locator('#rhythm-bubble[data-slot="chat-bubble"]');
    const markdown = page.locator('[data-slot="assistant-markdown"]');
    await expect(bubble.locator(":scope > p").first()).toHaveCSS("white-space", "pre-wrap");

    for (const role of ["user", "assistant"]) {
      const single = page.locator(
        `[data-slot="chat-bubble"][data-chat-role="${role}"]:has(> p:only-child)`,
      );
      await expect(single.locator(":scope > p")).toHaveCSS("white-space", "pre-wrap");
      const { leading, trailing } = await measureRhythm(single);
      expect(leading, `${role} paragraph leading trim`).toBeCloseTo(0, 1);
      expect(trailing, `${role} paragraph trailing trim`).toBeCloseTo(0, 1);
    }

    for (const [name, root, tags] of [
      ["ChatBubble", bubble, ["H2", "P", "P", "H2", "H3", "P", "H2"]],
      ["Prose", page.locator("#rhythm-prose"), ["H2", "P", "P", "H2", "H3", "P", "H2"]],
      [
        "Prose in Message",
        page.locator("#rhythm-nested-prose"),
        ["H2", "P", "P", "H2", "H3", "P", "H2"],
      ],
      ["AssistantMarkdown", markdown, ["H2", "P", "P", "H2", "FIGURE", "H2"]],
    ] as const) {
      await test.step(name, async () => {
        await expect(root).toBeVisible();
        const {
          display,
          tags: actualTags,
          leading,
          trailing,
          gaps,
          prose,
          section,
        } = await measureRhythm(root);
        expect(actualTags).toEqual(tags);
        expect(display).toBe(name === "ChatBubble" ? "block" : "grid");
        expect(leading).toBeCloseTo(0, 1);
        expect(trailing).toBeCloseTo(0, 1);

        const withinGroup = prose / 2;
        const betweenGroups = section + withinGroup;
        expect(withinGroup).toBeGreaterThan(0);
        expect(betweenGroups).toBeGreaterThan(prose);
        const expectedGaps = [
          withinGroup,
          prose,
          betweenGroups,
          withinGroup,
          ...(name === "AssistantMarkdown" ? [] : [withinGroup]),
          betweenGroups,
        ];
        expect(gaps).toEqual(expectedGaps.map((gap) => expect.closeTo(gap, 1)));
      });
    }
  });
}
