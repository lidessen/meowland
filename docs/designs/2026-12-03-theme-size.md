# Theme size

**Status:** accepted on 2026-12-03 after a challenger review (accept with changes; the required
changes are applied below). The maintainer allows public interface changes for this work and asked
for the correct shape without transitional layers.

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

## Decisions

### 1. Part selectors drop the `:scope` doubling

`selectorForPart` emits

```css
:where([data-slot="x"],[data-meowcss-part~="x"]): where(: scope, *);
```

instead of the four alternatives. Both attributes stay, so nothing about the DOM, the style plugin
or hand-written markup changes.

- A selector that contains `:scope` is not implicitly prefixed with the scope root, and the
  `@scope` block still limits the subject to the scoped subtree. `:where(:scope,*)` therefore
  matches the scope root and its descendants, exactly as the `:scope[…]` alternatives did.
- Checked in Chromium against the current form: the scope root, a descendant, an element past a
  boundary, a nested theme root, a part outside every scope, a descendant combinator whose
  ancestor is the root, and one whose ancestor is outside the scope all resolve identically.
- Specificity stays zero.
- The assembled CSS drops from 658k to 481k characters (-27%). JavaScript size does not change.

The first draft proposed writing every part's slot into `data-meowcss-part` and matching only
that attribute. The review found that it makes all styling depend on the style plugin (meowjsx
core writes `data-slot`; only the plugin writes `data-meowcss-part`), breaks hand-written fixtures
and the docs highlighter and search regexes, and still leaves raw `data-slot` selectors in base,
layout, progress and several specificity bumps. The `:scope` change saves the same characters with
none of that.

### 2. A theme is a preset plus optional style families

**Removed exports** (each consumer must migrate; none keeps a narrower meaning):
`standardTheme`, `journalTheme`, `meowTheme`, `ottrTheme`, `doodleTheme`, `pineTheme`,
`irisTheme`, `extendStandardTheme`, `standardThemeStyles`, `standardThemeTokens` and the
`*ThemeTokens` arrays.

**Added:**

```ts
import { chatStyles, defineMeowtailTheme, irisPreset } from "meowtail/theme";

export const theme = defineMeowtailTheme({
  preset: irisPreset, // ui tokens, default density; standardPreset when omitted
  families: [chatStyles], // optional
  tokens: [hostTokens], // optional host tokens
  styles: [hostStyles], // optional host fragments, placed before utilities
});
```

- **Presets** are `standardPreset`, `journalPreset`, `meowPreset`, `ottrPreset`, `doodlePreset`,
  `pinePreset` and `irisPreset`: the `ui` token values and the default selection. Their fonts stay
  exported as today.
- **The core is always present:** foundations, every component outside `src/chat/`, shared styles,
  base and utilities, and the core tokens (`ui`, alert, code highlight, chart).
- **`chatStyles` is the only family.** It is an opaque constant built inside Meowtail: the
  fragments for components under `src/chat/` and `chatTokens`, which no core fragment reads.
  It is exported from `meowtail/theme`; an app that never imports it does not bundle it, because
  its fragments live under `src/theme/chat/` and no core fragment refers to a chat part.
  `defineMeowtailTheme` knows where its fragments go: chat component rules after the core
  component rules, Assistant after the cross-family rules. Families do not declare positions;
  there is no public slot mechanism until a second family needs one.
- **Mixed fragments split by owner.** Core fragments that also paint chat parts move those rules
  into the chat family: state badge (Message, ChatStatus, Task, Tool), prose (message content,
  ChatBubble, AssistantMarkdown), action row (Question), image preview (Attachments, PromptInput)
  and popover (PromptInput). The `Sources` rules in `chat/records.styles.ts` paint a core
  component and move to a core fragment.
- **The order moves on purpose.** Chat rules used to sit in the middle of the list; they now
  follow all core component rules. Where a chat and a core rule tie on the same element
  (Attachments and ImagePreview), the browser theme specs and a screenshot review of the chat
  stories decide the order, not an assumption.
- **`defineMeowtailTheme` also fixes a host-order bug.** Meowpress placed `siteStyles` after
  `utilityStyles`, so a utility class could not override a site rule. Host styles now always come
  before utilities.
- **A missing family is reported during render.** The theme plugin's render hook checks each
  rendered part's component name against the chat family's component list and warns once in
  development (the `process.env.NODE_ENV` gate used elsewhere) when the mounted theme lacks
  `chatStyles`. It needs no DOM reads. Static hosts assemble their theme themselves.

**Consumers to migrate:** `examples/browser` (including `json-assistant.ts`, which needs
`chatStyles`), `apps/showcase`, `apps/docs/theme.ts` and `component-theme.ts`, Meowbook's
`default-preview.ts` (arbitrary stories, so core plus chat), Meowpress `src/theme.ts`, Meowslides
`src/theme/index.ts`, the Meowtail fixtures and stories, and the docs that name the removed
exports.

## Alternatives considered

- **Components inject their own styles on mount.** It would make the theme exactly as large as
  the page, but it breaks explicit CSS delivery: static hosts (Meowpress, Meowbook) write the theme
  CSS at build time and know nothing about which components a page mounts. Insertion order would
  also follow mount order and break the fixed cascade.
- **Apps list each component's styles.** Exact, but with 113 fragments and composites that reuse
  other parts' styles (Dialog uses Button's), an app cannot know the list. A forgotten fragment is
  an unstyled control, not an error.
- **Cascade layers for the fixed order.** `@layer` would make insertion order irrelevant, but
  unlayered host CSS then always wins over every theme rule, which changes how host overrides
  work. Not needed, because assembly owns the order.
- **A theme root is never a part.** That would remove the `:scope` forms without a suffix, but a
  theme can be applied to any element, including a component's root (a dialog or a region a host
  themes on its own), and `theme-scope.spec.ts` requires that root to keep its part styles.

## Plan

1. Decision 1 in meowcss, with its unit and theme-scope coverage.
2. Decision 2 in Meowtail and every consumer listed above, in one change with no compatibility
   exports.
3. Budgets set from a `--measure` run after both, with the Button-plus-theme consumer as the guard.
