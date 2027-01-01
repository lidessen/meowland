# Zero-build static themes

A browser can run Meowtail directly from the published ESM files. The host provides an
import map before the first module script. Resolve package roots and subpaths through
`package.json` exports and pin each dependency to a single copy. Shared URLs preserve
MeowJSX runtime identity and MeowCSS token and fragment identity. The
[example page](../../packages/meowtail/README.md#zero-build-static-themes) includes Floating UI.

## One stylesheet per theme

With no stylesheet, controls keep their behavior and native browser presentation.
Link one `meowtail/themes/<name>.css` for the complete core. Change the same link's
`href` to switch themes without remounting components. Add `meowtail/content.css` or
`meowtail/chat.css` when using those families.

The build reads the complete values registered by each JS preset. It emits light and dark
defaults, explicit scheme and density selections, and the preset's responsive typography.
Each theme declares the same layer order and scopes each layer's rules.

```css
@layer meowtail.base, meowtail.components, meowtail.theme, meowtail.utilities;
@layer meowtail.components {
  @scope (:where(:root, [data-meowcss-theme])) to (:where([data-meowcss-boundary])) {
    /* Shared component rules */
  }
}
```

The base layer sets the preset's UI tokens before responsive foundation rules. The components
layer paints parts. The theme layer supplies content palettes, decorations and responsive type. Utilities come last. Unlayered host styles mounted
with `mountStyles` override normal declarations in all four layers. Scope boundaries stop
selector matching. Inherited properties can still cross the boundary.

## Wireframes and defaults

Choose `base.css` or import `basePreset` from `meowtail/themes/base` for grayscale states,
hairlines, restrained corners and flat surfaces. This also supplies neutral palettes for
syntax and charts. `defineMeowtailTheme()` still uses `standardPreset` with blue accents,
rounded controls and shadows. Importing a preset alone mounts no styles.

## Verification

Run these commands from the repository root with Chromium installed for Playwright.

```sh
bun run build
bun node_modules/@playwright/test/cli.js test --config packages/meowtail/static-theme-smoke.playwright.config.ts
bun scripts/size-budget.ts
```

The smoke server reads the public module paths from the package manifests and serves built
files locally. Chromium checks headless interaction, the scope boundary, Base, Standard,
Pine and an unlayered host override. The budget counts each complete stylesheet separately.
