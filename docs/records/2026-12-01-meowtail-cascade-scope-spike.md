# Meowtail cascade and scope spike

On 2026-12-01 the scope implementation and a candidate cascade order were checked in Chromium and
WebKit against the phase 2 local build. The candidate is `@layer theme, base, meowtail, utilities;`.
It gives Tailwind's generated theme variables the first named layer, lets a host put resets in
`base`, and orders Meowtail's theme before Tailwind utilities. A page that already declares one of
these names must declare the order before its first layer use, since CSS fixes each layer's place
at its first declaration.

The experiment compiled `p-1` using the project's Tailwind 4.3.5 compiler and `tailwindInput`, with
the `@tailwind utilities` directive enclosed in `@layer utilities`. The Meowtail theme was enclosed
in `@layer meowtail`. A base-layer `button` reset set 37px padding, the theme set 14px, and the
generated utility set 4px. In Chromium and WebKit, an ordinary themed button had 14px, the utility
button had 4px even when the theme selector had greater specificity, and a button beyond a
`data-meowcss-boundary` had the base reset's 37px. A separately themed root inside that boundary
again had 14px. An unlayered `button` rule set 25px on each of them, and a more specific unlayered
`[data-slot="button"]` rule set 11px. The foreign boundary limits Meowtail's scoped rules. It does
not limit rules a host writes outside that scope or prevent CSS inheritance across the boundary.

The same layer order and scoped selectors produced the same three values in an open Shadow DOM.
The static probe also ran the stylesheet through `Bun.build` and observed the same result in both
engines. An independent `@scope` probe confirmed that `@keyframes` inside the scope actually ran in
both engines. A theme mounted with `createMeowtailTheme({ page: false, tailwind: false })` and a
layer-wrapped `standardTheme.cssText` gave a real Button its default `0px 14px` padding. Supplying
the candidate utility layer changed a `p-1` Button to 4px, and an unlayered reset changed both to
25px. The runtime probe injected the compiled utility CSS separately. It did not modify or verify
the runtime scanner's emission of the proposed utilities layer.

The selector and layer checks are in
[`theme-scope.spec.ts`](../../packages/meowtail/tests/browser/theme/theme-scope.spec.ts) and
[`cascade-layers.spec.ts`](../../packages/meowtail/tests/browser/theme/cascade-layers.spec.ts).
They check root token and part matching, composed part identities, an external boundary, nested
theme re-entry, generated utilities, host rules, and a shadow root. During the migration the
static tests ran with temporary Playwright configs selecting Chromium or WebKit without Meowbook's
server. Once the component migration builds cleanly, run the repository's regular browser config:

```sh
bun node_modules/@playwright/test/cli.js test --config packages/meowtail/playwright.config.ts packages/meowtail/tests/browser/theme/theme-scope.spec.ts packages/meowtail/tests/browser/theme/cascade-layers.spec.ts
```

Adopt the candidate ordering for the later layer migration, with the host CSS rule and its audit
kept in force. Move both theme delivery and the Tailwind compiler to the named layers in the same
change, and declare the order before either emits a layer. Repeat the runtime scanner and static
consumer checks on that implementation. `!important` declarations use reversed layer precedence
and need their own checks where a component relies on them. The spike does not establish support
for browsers without CSS `@scope`.
