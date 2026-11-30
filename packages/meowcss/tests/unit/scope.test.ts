import { expect, test } from "bun:test";
import { css, defineOptions, defineTheme, defineTokens } from "../../src/index";

test("theme assembly scopes rules while keeping the root in token selectors", () => {
  const options = defineOptions("scope-test", { density: ["compact", "normal"] });
  const tokens = defineTokens("scope-test", {
    ink: ["black", "white"],
    gap: options.by.density(["4px", "8px"]),
  });
  const theme = defineTheme({
    options,
    defaults: { scheme: "light", density: "normal" },
    tokens: [tokens],
    styles: css`
      .control {
        color: ${tokens.ink};
      }
    `,
  });
  expect(theme.cssText).toContain(
    '@scope (:where([data-meowcss-theme="scope-test"])) to (:where([data-meowcss-boundary])) {',
  );
  expect(theme.cssText).toContain(
    ':where([data-meowcss-scope], :scope[data-meowcss-scope]):where([data-option-scope-test-density="compact"])',
  );
  expect(theme.cssText).toContain(".control {\n        color: var(--scope-test-ink);");
});
