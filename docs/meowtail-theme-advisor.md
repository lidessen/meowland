# Meowtail theme advisor

`scripts/meowtail-theme-advisor.ts` is a small advice-only analyzer for a single self-contained
`.tsx` page. It parses the file with the workspace's existing `@babel/parser` (the same dependency
used by `scripts/theme-build.ts`), checks the page's imports, theme call and escape hatches, and
prints either:

- a copy-pasteable `assembleMeowtailTheme` candidate configuration and its minimal style groups, or
- a "keep `defineMeowtailTheme`" report listing every reason static analysis could not confirm a
  minimal group set.

It never rewrites source, resolves local imports, acts as a bundler plugin or measures bundle size.
Static analysis cannot prove absolute safety: even when the advisor emits a candidate
configuration, still inspect any components, props, or markup supplied dynamically by the host
before migrating. The exported API is `analyzeMeowtailThemePage(source)` and
`formatThemeAdvice(advice)`.

## Usage

```sh
bun scripts/meowtail-theme-advisor.ts packages/meowtail/tests/fixtures/size-budget/form-page.tsx
bun scripts/meowtail-theme-advisor.ts packages/meowtail/tests/fixtures/size-budget/dashboard-page.tsx
```

For the size-budget fixtures, `form.tsx` and `dashboard.tsx` are thin re-export entry shells so
the bundle/file-size entries stay narrow, while the real single-file JSX lives in `form-page.tsx`
and `dashboard-page.tsx`. For the rules above, the CLI reports:

- `form-page.tsx`: candidate (`layoutStyleGroup`, `cardStyleGroup`, `formStyleGroup`).
- `dashboard-page.tsx`: candidate (`buttonStyleGroup`, `cardStyleGroup`, `pageShellStyleGroup`,
  `statusStyleGroup`, `dataDisplayStyleGroup`).
- `form.tsx` / `dashboard.tsx`: keep the full theme (conservative bailout on module re-export
  entry shells without a direct `defineMeowtailTheme` import and call).
- `desktop.tsx`: keep the full theme (uncovered shell components such as `AppBar`, `Sidebar*`,
  `WindowTitleBar`, `Badge` and `Drawer`).
- `agent-session.tsx`: keep the full theme (`meowtail/chat`, `chatStyles`, and the `families`
  configuration).

The emitted snippet imports only the required groups (plus a built-in preset when one was passed)
and omits groups already covered by a broader selected group.

## Closed 8-group scope

The analyzer allows only components covered by the eight style groups in
`packages/meowtail/src/theme/groups.ts`:

- `buttonStyleGroup`: `Button`.
- `layoutStyleGroup`: `Stack`, `Inline`, `Grid`, `Container`.
- `cardStyleGroup`: `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`,
  `CardFooter`, `CardAction`, `ActionRow` (shared action-row rules).
- `pageShellStyleGroup`: `PageFrame` and its parts, `PageHeader` and its parts, plus the layout
  primitives.
- `statusStyleGroup`: `Status`, `StatusDot`.
- `tableStyleGroup`: `Table`, `Checkbox` and its parts.
- `dataDisplayStyleGroup`: `Stat` and its parts, `Chart`, `Table`, `Checkbox` and its parts.
- `formStyleGroup`: `Form`, `FormActions`, `Field*`, `Fieldset*`, `Input`, `Textarea`,
  `NativeSelect*`, `Select*`, `Checkbox*`, `Switch*`, `RadioGroup*`, `Button`, `ActionRow`,
  `Alert*`.

From `meowtail`, only type-only imports, `createMeowtail` (used cleanly as
`createRuntime({ plugins: [createMeowtail()] })` without `overrides` or `replaceComponent`),
`Icon`, `iconNames`, and the covered components are allowed. From `meowtail/theme`, only
`defineMeowtailTheme`, the seven built-in presets (`standardPreset`, `journalPreset`, `meowPreset`,
`ottrPreset`, `doodlePreset`, `pinePreset`, `irisPreset`), `uiTokens` and `logoTokens` are allowed.
Other safe packages in the allowlist are `meowtail/web`, `meowjsx`, `meowjsx/signal`, `meowjsx/web`
and `meowcss/web`.

## Fail-closed bailouts

The advisor advises keeping the full `defineMeowtailTheme` on any of:

1. **Opaque dependencies**: any import outside the safe package set (third-party packages, for
   example).
2. **Local multi-file imports**: relative, absolute, `file:` or drive-letter module specifiers.
3. **Dynamic references and escape hatches**: `import(...)`, `require(...)`, namespace imports,
   `meowtail/json`, `meowjsx/json`, `meowtail/chat`, `overrides`,
   `replaceComponent`, JSX spread `{...props}`, `data-slot`, `data-meowcss-part`, direct `meow-*`
   class attributes, `dangerouslySetInnerHTML`, `innerHTML`, `raw(...)`, or dynamic JSX factory
   calls (`h`, `createElement`, `jsx`, `jsxs`, `jsxDEV`, including imported aliases, shadowed
   bindings, and member-expression calls) whose first argument is not a string literal or an
   unshadowed known named import.
4. **Unrecognized, dynamic, or shadowed JSX components**: any JSX element other than lowercase
   intrinsic HTML/SVG/custom tags or unshadowed known named imports from `meowtail`,
   `meowtail/content` or `meowtail/icons` — including
   dynamically assigned or aliased components (e.g. `const C = window.control; <C />`),
   member-expression components (e.g. `<Foo.Bar />`), namespaced JSX elements, components passed
   via parameters or props, and shadowed component imports.
5. **Unknown or uncovered components**: any `meowtail`, `meowtail/content` or `meowtail/icons`
   value import outside the closed 8-group allowlist (for example `StatGroup`, `Page`, `Section`,
   `EmptyStack`, `AppBar`, `Sidebar*`, `Badge`, `Dialog`); outside `meowtail/registry`, only
   `createMeowtail` is accepted.
6. **Complex theme configuration**: anything other than one direct, unshadowed
   `defineMeowtailTheme()` or `defineMeowtailTheme({ preset: <builtinPreset> })` call — including
   `families`, recipe axes (`palette`, `size`, `radius`, `shadow`, `decoration`, `density`),
   `tokens`, `styles`, custom or unknown presets, spread/computed/variable arguments, aliased or
   shadowed `defineMeowtailTheme`, or zero/multiple calls.
