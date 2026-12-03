# Theme size

**Status:** proposed on 2026-12-03. The maintainer allows public interface changes for this work
and asked for the correct shape without transitional layers.

An app that renders one `Button` with `standardTheme` loads 57k of gzip JavaScript, and 46k of it
is the theme. Once assembled, the theme's CSS text is 658k characters, which the browser parses on
every page load. This proposal makes the theme carry only the styles an app uses and makes each
rule shorter. It also records two fixes that already landed because they change no contract.

## What the measurements show

All sizes are gzip bytes from the built packages unless marked as characters.

| Case                                | Before | Now (after the landed fixes) |
| ----------------------------------- | -----: | ---------------------------: |
| `Button` only                       |   9.7k |                         9.7k |
| `Button` + `standardTheme`, mounted |  74.5k |                        56.7k |
| `standardTheme` alone               |  63.6k |                        46.4k |
| `standardTheme.cssText`, characters |   658k |                         658k |

Where the theme's CSS text comes from:

- **Selectors are 472k of the 658k characters (72%).** Every part reference expands to four
  alternatives: `data-slot` and `data-meowcss-part`, each with and without `:scope`.
  `:where([data-slot="meta-row"], [data-meowcss-part~="meta-row"], :scope[data-slot="meta-row"], :scope[data-meowcss-part~="meta-row"])`
  is 133 characters for one part.
- **Chat styles are 169k characters (26%)**, and every theme carries them. PromptInput alone is
  48k. An app that never renders a conversation still parses them.
- Component styles are 395k, shared styles (prose, field surface) 56k, foundations and utilities
  17k.

Why the four alternatives exist:

- `data-slot` is the part's public identity. `data-meowcss-part` lists the extra parts a composed
  element also styles (a `PopoverTrigger` rendered as a `Button` is `data-slot="popover-trigger"`
  and `data-meowcss-part="button"`).
- The theme is one `@scope (theme root) to (boundary)` block. Inside `@scope`, a selector without
  `:scope` only matches descendants of the root. A theme root may itself be a part, and
  `theme-scope.spec.ts` requires that it is styled, so every part also needs a `:scope` form.
  Checked in Chromium: `:where([data-p~="a"])` does not match the scope root;
  `:where([data-p~="a"], :scope[data-p~="a"])` does.

## Landed: no contract change

1. **Build compaction.** `scripts/build.ts` compacts every `css` template in the emitted
   JavaScript: comments go, whitespace runs become one space, and spaces next to `{`, `}`, `;`
   and `,` go. Quoted strings, escapes and spaces beside interpolations stay. Source keeps its
   comments. The theme JavaScript dropped from 63.6k to 46.4k (-27%).
2. **The size budget measures what loads.** The old check bundled each entry without code
   splitting, so every dynamic `import()` counted as if it loaded at once. The full `meowtail`
   entry read 589k, but 463k of that (Shiki grammars, the Mermaid renderer) loads only when a page
   shows code or a diagram. The check now reports `initial` and `lazy` separately and adds two
   consumers: `Button`, and `Button` with `standardTheme` mounted.

## Proposal

### 1. One styling attribute

Every part element writes `data-meowcss-part` with its own slot first and then the parts it
composes: `data-meowcss-part="button"` on a `Button`,
`data-meowcss-part="popover-trigger button"` on a `PopoverTrigger` rendered as a `Button`.
`data-slot` stays the public identity for hosts, tests and tools and is unchanged.

`selectorForPart` then emits two alternatives instead of four:
`:where([data-meowcss-part~="x"], :scope[data-meowcss-part~="x"])`.

- The assembled CSS drops from 658k to 478k characters (-27%) with no change to which elements
  match.
- Each part element carries one more attribute, about 25 bytes in server-rendered HTML.
- The theme no longer matches on `data-slot`. Markup written by hand that sets only `data-slot`
  (stories, tests, static fixtures) must also set `data-meowcss-part`; the theme-scope spec is
  updated to say so.

### 2. A theme is tokens plus the style families an app uses

The seven prebuilt themes (`standardTheme`, `journalTheme`, `meowTheme`, `ottrTheme`,
`doodleTheme`, `pineTheme`, `irisTheme`) all carry the same 130 fragments and differ only in token
values and default density. `extendStandardTheme` appends host fragments to the same list.

They are replaced by one assembly function and token presets:

```ts
import { defineMeowtailTheme, irisPreset } from "meowtail/theme";
import { chatStyles } from "meowtail/chat/theme";

export const theme = defineMeowtailTheme({
  preset: irisPreset, // tokens and default density; standardPreset when omitted
  families: [chatStyles], // optional style families beyond the components
  tokens: [hostTokens], // optional host tokens
  styles: [hostStyles], // optional host fragments
});
```

- **The core family is always present:** foundations, every `meowtail` and `meowtail/components`
  component, shared styles and utilities.
- **`chatStyles` is a family**, exported next to the chat components (`meowtail/chat/theme`) and
  required by `meowtail/chat`, `meowtail/json` and the Assistant.
- **Cascade order stays fixed by assembly, not by call order:** core component families, then
  each family in a fixed rank, then the cross-family rules (state badge, action row), then
  composites (Assistant), then base, then host styles, then utilities. A family declares which of
  those slots its fragments go in.
- **A missing family is reported, not silent.** Each family defines a marker custom property. In
  development, the first chat component that mounts in a scope without it warns once, naming
  `chatStyles`.
- `standardTheme` remains as the prebuilt core theme for the common case
  (`defineMeowtailTheme({})`). The six named prebuilt themes become presets.

An app with only core components drops chat's 169k characters; with proposal 1 the core theme is
about 350k characters, about half of today's.

## Alternatives considered

- **Components inject their own styles on mount.** It would make the theme exactly as large as
  the page, but it breaks explicit CSS delivery: static hosts (Meowpress, Meowbook) write the theme
  CSS at build time and know nothing about which components a page mounts. Insertion order would
  also follow mount order and break the fixed cascade.
- **Apps list each component's styles.** Exact, but with 130 fragments and composites that reuse
  other parts' styles (Dialog uses Button's), an app cannot know the list. A forgotten fragment is
  an unstyled control, not an error.
- **Cascade layers for the fixed order.** `@layer` would make insertion order irrelevant, but
  unlayered host CSS then always wins over every theme rule, which changes how host overrides
  work. Not needed for families, because assembly owns the order.
- **Shorter attribute name (`data-part`).** Saves another 43k characters, but `data-meowcss-part`
  is meowcss's namespaced hook and a bare `data-part` collides with other libraries.

## Plan

1. Proposal 1 in meowjsx and meowcss: the style plugin writes the slot list, `selectorForPart`
   emits two alternatives, hand-written fixtures add the attribute.
2. Proposal 2 in meowtail: `defineMeowtailTheme`, the presets, the chat family and its marker,
   the move of chat fragments, and every consumer in the repository (examples, apps, docs, blocks,
   Meowpress, Meowbook, Meowslides).
3. Budgets set from a `--measure` run after both, with the core-theme consumer as the guard.
