/** Host decoration survives; the component's structural contract takes precedence. */
export function layoutStyle(style: unknown, structure: Record<string, string | number>) {
  if (typeof style === "string") {
    const declarations = Object.entries(structure)
      .map(
        ([name, value]) =>
          name.replace(/[A-Z]/g, (letter) => "-" + letter.toLowerCase()) + ":" + value,
      )
      .join(";");
    return style + ";" + declarations;
  }
  return {
    ...(style && typeof style === "object" && !Array.isArray(style) ? style : {}),
    ...structure,
  };
}

const gapFallback: Readonly<Record<string, string>> = {
  none: "0px",
  group: "var(--ui-space-group, 8px)",
  section: "var(--ui-space-section, 20px)",
  panel: "var(--ui-space-panel, 24px)",
};

/**
 * Structural gap declarations for layout components. The theme still owns the spacing through
 * its tokens; the literal fallback keeps space between children when no stylesheet is loaded.
 */
export function gapStyle(
  gap: unknown,
  rowGap: unknown,
  columnGap: unknown,
): Record<string, string> {
  const declarations: Record<string, string> = {};
  if (typeof gap === "string" && gapFallback[gap]) declarations.gap = gapFallback[gap]!;
  if (typeof rowGap === "string" && rowGap !== "auto" && gapFallback[rowGap])
    declarations.rowGap = gapFallback[rowGap]!;
  if (typeof columnGap === "string" && columnGap !== "auto" && gapFallback[columnGap])
    declarations.columnGap = gapFallback[columnGap]!;
  return declarations;
}
