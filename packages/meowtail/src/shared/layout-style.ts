function declarations(structure: Readonly<Record<string, string | number>>): string {
  return Object.entries(structure)
    .map(
      ([name, value]) =>
        name.replace(/[A-Z]/g, (letter) => "-" + letter.toLowerCase()) + ":" + value,
    )
    .join(";");
}

function styleDefines(style: unknown, name: string): boolean {
  const kebab = name.replace(/[A-Z]/g, (letter) => "-" + letter.toLowerCase());
  if (typeof style === "string") return new RegExp(`(?:^|;)\\s*${kebab}\\s*:`, "i").test(style);
  if (!style || typeof style !== "object" || Array.isArray(style)) return false;
  const record = style as Record<string, unknown>;
  return record[name] !== undefined || record[kebab] !== undefined;
}

/** Host decoration survives; the component's structural contract takes precedence. */
export function layoutStyle(
  style: unknown,
  structure: Record<string, string | number>,
  defaults?: Readonly<Record<string, string | number>>,
) {
  let resolved: Record<string, string | number> = structure;
  if (defaults) {
    resolved = { ...structure };
    for (const [name, value] of Object.entries(defaults))
      if (!styleDefines(style, name)) resolved[name] = value;
  }
  if (typeof style === "string") return style + ";" + declarations(resolved);
  return {
    ...(style && typeof style === "object" && !Array.isArray(style) ? style : {}),
    ...resolved,
  };
}

/**
 * Zero-CSS placement defaults that host style may override, unlike the component's structural
 * contract in `layoutStyle`.
 */
export function fallbackStyle(style: unknown, defaults: Record<string, string | number>) {
  if (typeof style === "string") {
    const prefix = declarations(defaults);
    return prefix && style ? prefix + ";" + style : prefix || style;
  }
  return {
    ...defaults,
    ...(style && typeof style === "object" && !Array.isArray(style) ? style : {}),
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
