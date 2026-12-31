import { expect, test } from "bun:test";
import {
  css,
  DEFAULT_THEME_ROOT,
  defineOptions,
  defineTheme,
  defineTokens,
  layer,
  layerOrder,
} from "meowcss";

const options = defineOptions("layer-test", { density: ["compact", "normal"] });
const tokens = defineTokens("layer-test", {
  ink: ["black", "white"],
  gap: options.by.density(["4px", "8px"]),
});
const styles = css`
  .control {
    color: ${tokens.ink};
  }
`;
const theme = defineTheme({
  options,
  defaults: { scheme: "light", density: "normal" },
  tokens: [tokens],
  styles,
  root: DEFAULT_THEME_ROOT,
});

test("layerOrder declares the cascade order as one statement", () => {
  const declaration = layerOrder(
    "meowtail.base",
    "meowtail.components",
    "meowtail.theme",
    "meowtail.utilities",
  );
  expect(declaration.text).toBe(
    "@layer meowtail.base, meowtail.components, meowtail.theme, meowtail.utilities;",
  );
  expect(String(declaration)).toBe(declaration.text);
  expect(layerOrder(["base", "components", "theme", "utilities"]).text).toBe(
    "@layer base, components, theme, utilities;",
  );
  expect(() => layerOrder()).toThrow("Expected at least one CSS layer name");
  expect(() => layerOrder("valid", "bad layer")).toThrow("Invalid CSS layer name: bad layer");
  expect(() => layerOrder("")).toThrow("Invalid CSS layer name: ");
});

test("layer wraps fragments, assembled themes and nested blocks in named layers", () => {
  const fragment = css`
    .local {
      padding: 4px;
    }
  `;
  const wrappedFragment = layer("meowtail.components", fragment);
  expect(wrappedFragment.text.startsWith("@layer meowtail.components {\n")).toBe(true);
  expect(wrappedFragment.text).toContain(fragment.text);
  expect(wrappedFragment.text.endsWith("\n}")).toBe(true);
  const wrappedTheme = layer("meowtail.theme", theme);
  expect(wrappedTheme.text.startsWith("@layer meowtail.theme {\n@scope ")).toBe(true);
  expect(wrappedTheme.text.endsWith("\n}")).toBe(true);
  expect(wrappedTheme.text).toContain(theme.cssText);
  expect(layer("outer", [layer("inner", fragment), ".tail { margin: 0; }"]).text).toBe(
    `@layer outer {\n@layer inner {\n${fragment.text}\n}\n.tail { margin: 0; }\n}`,
  );
  expect(layer("empty", "").text).toBe("@layer empty {}");
  expect(layer("blank", "  \n\t ").text).toBe("@layer blank {}");
  expect(() => layer("bad layer", fragment)).toThrow("Invalid CSS layer name: bad layer");
});

test("defineTheme can declare layer order and wrap the assembled stylesheet", () => {
  const layered = defineTheme({
    options,
    defaults: { scheme: "light", density: "normal" },
    tokens: [tokens],
    styles,
    root: DEFAULT_THEME_ROOT,
    layerOrder: ["meowtail.base", "meowtail.components", "meowtail.theme", "meowtail.utilities"],
    layer: "meowtail.theme",
  });
  expect(
    layered.cssText.startsWith(
      "@layer meowtail.base, meowtail.components, meowtail.theme, meowtail.utilities;\n" +
        "@layer meowtail.theme {\n@scope (:where(:root, [data-meowcss-theme])) to (:where([data-meowcss-boundary])) {",
    ),
  ).toBe(true);
  expect(layered.cssText.indexOf("@layer meowtail.base,")).toBeLessThan(
    layered.cssText.indexOf("@layer meowtail.theme {"),
  );
  expect(layered.cssText.endsWith("\n}\n}")).toBe(true);
  expect(theme.cssText.startsWith("@scope ")).toBe(true);
  expect(theme.cssText).not.toContain("@layer");
  expect(() =>
    defineTheme({
      options,
      defaults: { scheme: "light", density: "normal" },
      tokens: [tokens],
      styles,
      layer: "bad layer",
    }),
  ).toThrow("Invalid CSS layer name: bad layer");
});
