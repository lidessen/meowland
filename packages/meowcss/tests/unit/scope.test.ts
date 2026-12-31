import { expect, test } from "bun:test";
import {
  css,
  DEFAULT_THEME_ROOT,
  defineOptions,
  defineTheme,
  defineTokens,
  themeAttributes,
} from "meowcss";

function scopedTheme(config: { root?: string } = {}) {
  const options = defineOptions("scope-test", { density: ["compact", "normal"] });
  const tokens = defineTokens("scope-test", {
    ink: ["black", "white"],
    gap: options.by.density(["4px", "8px"]),
  });
  const local = defineTokens("scope-test-local", { border: "1px" });
  const theme = defineTheme({
    options,
    defaults: { scheme: "light", density: "normal" },
    tokens: [tokens, { at: ".control", values: local }],
    styles: css`
      .control {
        color: ${tokens.ink};
        border-width: ${local.border};
      }
    `,
    ...config,
  });
  return { options, theme };
}

test("named themes default to their own data-meowcss-theme root and stop at boundaries", () => {
  const { theme } = scopedTheme();
  expect(theme.cssText).toContain(
    '@scope (:where([data-meowcss-theme="scope-test"])) to (:where([data-meowcss-boundary])) {',
  );
  expect(theme.cssText).not.toContain(":where(:root,");
  // Scope and source selectors stay independent of the theme name.
  expect(theme.cssText).toContain(
    ':where([data-meowcss-scope]):where(:scope,*):where([data-option-scope-test-density="compact"])',
  );
  expect(theme.cssText).toContain(".control {\n  --scope-test-local-border: 1px;");
  expect(theme.cssText).toContain(".control {\n        color: var(--scope-test-ink);");
});

test("DEFAULT_THEME_ROOT generalizes the scope to :root and any theme root", () => {
  const { theme } = scopedTheme({ root: DEFAULT_THEME_ROOT });
  expect(theme.cssText).toContain(
    "@scope (:where(:root, [data-meowcss-theme])) to (:where([data-meowcss-boundary])) {",
  );
  expect(theme.cssText).not.toContain('[data-meowcss-theme="scope-test"]');
  expect(theme.cssText).toContain(
    ':where([data-meowcss-scope]):where(:scope,*):where([data-option-scope-test-density="compact"])',
  );
  expect(theme.cssText).toContain(".control {\n  --scope-test-local-border: 1px;");
});

test("explicit root selectors preserve named theme scope behavior", () => {
  const { options, theme } = scopedTheme({ root: '[data-meowcss-theme="scope-test"]' });
  expect(theme.cssText).toContain(
    '@scope (:where([data-meowcss-theme="scope-test"])) to (:where([data-meowcss-boundary])) {',
  );
  expect(theme.cssText).toContain(".control {\n  --scope-test-local-border: 1px;");
  expect(themeAttributes(theme, options.select({ scheme: "dark" }))).toEqual({
    "data-meowcss-scope": "",
    "data-meowcss-theme": "scope-test",
    "data-meowcss-color-scheme": "dark",
    "data-option-scope-test-density": "normal",
  });
});

test("explicit roots with multiple selectors and empty roots are handled deterministically", () => {
  const { theme } = scopedTheme({ root: '[data-meowcss-theme="one"], [data-meowcss-theme="two"]' });
  expect(theme.cssText).toContain(
    '@scope (:where([data-meowcss-theme="one"], [data-meowcss-theme="two"])) to (:where([data-meowcss-boundary])) {',
  );
  expect(() => scopedTheme({ root: "   " })).toThrow("Missing theme root selector");
});
