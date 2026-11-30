import { describe, expect, test } from "bun:test";
import { cx } from "meowcss";
import { cn, resolveTailwindClass, uiTokens } from "meowtail/theme";

describe("Tailwind and shadcn semantic utilities", () => {
  test("cn aliases cx and composes class strings cleanly", () => {
    expect(cn).toBe(cx);
    expect(String(cn("flex flex-col", false, "gap-3", "bg-muted"))).toBe(
      "flex flex-col gap-3 bg-muted",
    );
  });

  test("semantic shadcn tokens resolve to uiTokens", () => {
    expect(resolveTailwindClass("bg-background")?.declarations).toBe(
      `background-color: ${uiTokens.surface.canvas};`,
    );
    expect(resolveTailwindClass("bg-card")?.declarations).toBe(
      `background-color: ${uiTokens.surface.raised};`,
    );
    expect(resolveTailwindClass("text-muted-foreground")?.declarations).toBe(
      `color: ${uiTokens.ink.secondary};`,
    );
    expect(resolveTailwindClass("border-border")?.declarations).toBe(
      `border-color: ${uiTokens.line.edge};`,
    );
  });
});
