import { describe, expect, test } from "bun:test";
import { cx } from "meowcss";
import { css } from "meowcss/meowjsx";
import {
  cn,
  extendStandardTheme,
  irisTheme,
  standardTheme,
  tw,
  ui,
  uiTokens,
} from "meowtail/theme";

describe("Tailwind-familiar utilities", () => {
  test("all keys have stable class names and compose with other class values", () => {
    for (const [key, value] of Object.entries(tw)) {
      const suffix = key
        .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
        .replace(/([a-z])([0-9])/g, "$1-$2")
        .toLowerCase();
      expect(String(value)).toBe(`ui-tw-${suffix}`);
    }
    const composed = cx(tw.flex, tw.flexCol, tw.gap3, ui.p.group);
    expect(String(composed)).toBe("ui-tw-flex ui-tw-flex-col ui-tw-gap-3 ui-p-group");
    const text = css`
      ${composed}
    `.text;
    expect(text).toContain(`gap: ${uiTokens.space.section};`);
    expect(text).toContain(`padding: ${uiTokens.space.group};`);
  });

  test("cn aliases cx and semantic catalog values use theme tokens", () => {
    expect(cn).toBe(cx);
    expect(String(cn("flex", false, "bg-muted"))).toBe("flex bg-muted");
    expect(
      css`
        ${tw.bgBackground}
      `.text,
    ).toContain(`${uiTokens.surface.canvas}`);
    expect(
      css`
        ${tw.textMutedForeground}
      `.text,
    ).toContain(`${uiTokens.ink.secondary}`);
  });

  test("standard and iris themes emit the catalog", () => {
    for (const theme of [standardTheme, irisTheme]) {
      for (const name of ["flex", "flex-col", "gap-3", "bg-muted", "rounded-md"]) {
        expect(theme.cssText).toContain(`.ui-tw-${name}`);
      }
    }
  });

  test("extended themes place utilities after host styles", () => {
    const extension = css`
      .host {
        display: block;
      }
    `;
    const theme = extendStandardTheme({ styles: [extension] });
    expect(theme.cssText.indexOf(".host")).toBeLessThan(theme.cssText.indexOf(".ui-tw-flex"));
    expect(theme.cssText.match(/\.ui-tw-flex\s*\{/g)).toHaveLength(1);
  });
});
