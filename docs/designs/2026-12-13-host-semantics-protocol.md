# Host Semantics Protocol (Adaptive Composition v2 — L3 Forged)

Proposed and L3-forged on 2026-12-13 for Meowtail (`challenger` runs `136dc30c` and
`9f478246`). This protocol supersedes the `CardContent paint` and component-pair rules in
[adaptive composition](2026-12-12-adaptive-composition.md) while keeping `Card`
`data-card-depth`, `ItemGroup` internal variants, and `standardOptions.density` intact.

## What L3 Forging Removed vs Kept

After adversarial counterexample hunting (`136dc30c`) and strict subtraction/ablation
(`9f478246`), six redundant concepts from the initial draft were cut or routed back to their
existing owners:

| Candidate                                                                                                   | Verdict                | Existing Owner / Reason                                                                                                                                                                                                                                                             |
| ----------------------------------------------------------------------------------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `kind`, `surface`, `rhythm`, `selection`, host `density`, `--host-align-start`, fixed width-tier attributes | **Cut**                | Duplicate `Prose`, `Card variant` + `data-card-depth`, `ItemGroup variant="inset\|range"`, `Stack/Inline/Grid gap`, `standardOptions.density`, and component `density` options; multi-slot hosts (`Card` containing prose + list + table) cannot share a single `kind` or `rhythm`. |
| **Stamper `HostContext` (`edge`) + `--host-inset-*`**                                                       | **Keep**               | Only irreducible host-child gap: eliminates `CardContent paint` and `table.styles.ts` reverse imports of `Card`/`CardContent`, generalizes across `Card`/`Drawer`/`Dialog`/`Tabs` × `Table`/`ItemGroup`/`Terminal`, and fixes padding guesses.                                      |
| **Container breakpoint tokens (`uiTokens.layout`)**                                                         | **Keep (tokens only)** | De-duplicate literal thresholds without forcing 8 content-geometry breakpoints into 3 coarse width-tier attributes.                                                                                                                                                                 |
| **Single-DOM `Table narrow="stack"`**                                                                       | **Keep**               | Moves column-threshold reflow into `Table` with zero remounting and eliminates hand-written `ResizeObserver` + dual `<Stack>` in `blocks/dashboard-01.tsx`.                                                                                                                         |

## Single Irreducible Host Contract: Stamper `HostContext` + `--host-inset-*`

1. **Reactive `HostContext` (`HostEdge`)**:
   - `HostEdge = "contained" | "shared" | "bleed-inline"` (default `"contained"`).
   - `HostContext` carries a `Signal<HostEdge>` / `MaybeSignal<HostEdge>` (never a static
     mount-time snapshot, honoring MeowJSX's setup-once runtime).
   - Host slots (`CardContent`, `Drawer`, `Dialog`, `Tabs`) provide `HostContext` driven by
     `derived` / reactive option signals.
   - Consumers (`Table`, `ItemGroup`, `Terminal`) capture `useContext(HostContext)` **once in
     `setup`** (never inside `derived` or `keyed` callbacks) and stamp `data-host-edge` onto
     their **own root element** via `mapSignal`/`derived`.
2. **Self-selector styling & barrier isolation**:
   - Stylesheets match self-selectors only (e.g., `${table.root}[data-host-edge="shared"]`,
     `[data-host-edge="bleed-inline"]`), **never** ancestor selectors and **never**
     cross-importing `Card` or `CardContent`.
   - Every semantic barrier (`Table.cell`, `Popover`, `Dialog`, `Drawer`, `Terminal`, `Prose`,
     and framed `Card`) consumes outer `HostContext` on its own root if applicable and resets
     `HostContext` to `"contained"` for its inner slot—making nested `Card > Table > Cell >
     CodeBlock` or nested `Table` immune to leakage by construction.
3. **Host-authored `--host-inset-inline` & `--host-inset-block`**:
   - CSS cannot read back computed `padding` when a host receives Tailwind utility overrides
     (e.g. `p-4`). Therefore, padded host slots author their padding **through**
     `--host-inset-inline` and `--host-inset-block` (defaulting to `uiTokens.space.panel`),
     and embedded/nested-auto `Card` and `Grid`/`Inline` reset `--host-inset-*` to `0` and
     provide `edge="contained"` so non-full-width children cannot negative-margin into sibling
     columns. `Stack` transparently forwards `HostContext`.
   - `bleed-inline` children use `margin-inline: calc(-1 * var(--host-inset-inline, ...))` and
     align first/last tracks using `var(--host-inset-inline, ...)`, achieving zero-offset
     alignment across `Card`, `Drawer`, `Dialog`, and `Tabs`.

## Declarative Single-DOM `Table narrow="scroll-inline" | "stack"`

- `Table` accepts `narrow?: "scroll-inline" | "stack"` (default `"scroll-inline"`). Note
  that `narrow="stack"` inherits `columns` mount-time fixity.
- When `narrow="stack"`, `Table` observes its own root/scroller width via `ResizeObserver`
  (with proper cleanup) and toggles `data-narrow="true"` whenever container width drops
  below its **content-derived threshold** (`sum(columns.minWidth ?? column.width ?? default)`
  plus `selectColumnWidth` if selectable).
- Stacking uses **in-place CSS reflow on the single mounted DOM** (`thead` visually hidden as
  `sr-only` preserving accessibility, each body `<td>` labeled via `data-label` +
  `::before`), preserving cell VNodes, focus, IME state, selection checkboxes, and drafts
  without remounting—and replacing the manual `ResizeObserver` + dual `<Stack>` in
  [Recent orders](../../packages/meowtail/blocks/dashboard-01.tsx).

## 2-Phase Implementation Roadmap

- **Phase 1 — Stamper `HostContext`, `--host-inset-*` & Host/Block Migration**:
  Implement `HostContext`, migrate `Card`/`CardContent` (`paint` → `edge`), `Drawer`,
  `Dialog`, `Tabs`, `Grid`, `Inline`, `Stack`, `Table`, `ItemGroup`, `Terminal`, and semantic
  barriers; remove `table.styles.ts` reverse imports of `Card`/`CardContent`; add shared
  breakpoint tokens under `uiTokens.layout` where needed; update blocks, stories, docs,
  manifest, and unit tests.
- **Phase 2 — Single-DOM `Table narrow="stack"`**:
  Implement content-derived `narrow="stack"` reflow in `Table`, replace the manual
  `ResizeObserver` + dual DOM in `blocks/dashboard-01.tsx`, and add unit + browser tests.
