# ADR 0001: Components vs Blocks

- **Status:** Accepted
- **Date:** 2026-12-22
- **Scope:** `packages/meowtail`, `apps/docs`, `apps/showcase`
- **Related documents:**
  - [Blocks gallery design](../designs/2026-12-02-blocks-gallery.md)
  - [Host Semantics Protocol](../designs/2026-12-13-host-semantics-protocol.md)
  - [Meowtail component catalog](../../packages/meowtail/COMPONENTS.md)
  - [Block catalog](../../packages/meowtail/blocks/catalog.ts)
  - [Documentation site overview](../../apps/docs/README.md)

## Context

Meowland has grown from a small set of reactive UI primitives into a multi-domain UI capability
library spanning application shells, data tables, rich documents, agent conversations, and studio
media workflows. Today `packages/meowtail` maintains both a large public component surface
(organized across L0 Elements, L1 Patterns, and L2 Compositions in
[COMPONENTS.md](../../packages/meowtail/COMPONENTS.md)) and 35 complete screen Blocks across 10
categories in [blocks/catalog.ts](../../packages/meowtail/blocks/catalog.ts), including recent
additions such as [`studio-01`](../../packages/meowtail/blocks/studio-01.tsx) built on the Studio
media components (`AssetCard`, `AudioPreview`, `Gallery`, `Lightbox`, and `ReferenceUpload`).

Without an explicit, durable boundary between Components and Blocks, two opposing failure modes
emerge as the library scales:

1. **Under-invested components:** Treating the component library as a minimal atomic kit pushes
   repeated domain structure, keyboard behavior, layout alignment, and visual polish into every
   consumer and demo screen.
2. **Decaying Blocks:** Allowing complete screens to carry ad-hoc glue code and private CSS turns
   them into fragile, unmaintainable mudballs that hide defects in the underlying components rather
   than surfacing and fixing them.

Earlier design work in [2026-12-02-blocks-gallery.md](../designs/2026-12-02-blocks-gallery.md)
established how Blocks are named, previewed, and copied as host code. This ADR records the
fundamental architectural distinction between **Components** and **Blocks**, how they reinforce one
another, and how the showcase must organize and cross-reference them.

## Decision

Meowland enforces a strict three-pillar model separating Components, Blocks, and their showcase
presentation:

1. **Components are functions and expressions** — reusable, explicitly typed building blocks
   organized by capability domain across an intentionally large-scale library.
2. **Blocks are complete scenario compositions and living examples** — full business-scenario
   programs composed from public Components that verify integration and drive component refinement
   in reverse, never private-style mudballs.
3. **The showcase organizes Blocks by real-world scenario** and maintains **bidirectional
   cross-referencing** between Blocks and Components derived from real imports.

## Pillar 1: Components Are Functions and Expressions

A **Component** in Meowtail is a reusable unit of UI structure, interaction, and themed rendering
— analogous to a function or expression in a programming language. Given explicit inputs, it yields
predictable, accessible, themed output without hidden dependencies on a host product.

- **Clear, explicit props contracts:** Components declare typed props (and MeowJSX reactive signal
  inputs where updates occur after initial setup) alongside documented parts, keyboard contracts,
  and DOM semantics. Under MeowJSX's setup-once model, state changes flow through signals and
  derived values rather than re-running component bodies.
- **No hard coupling to business backends:** Components own generic structure, accessible wiring,
  interaction models, and theme styling through `meowcss` tokens and part selectors. They must not
  fetch data, enforce permissions, execute uploads, manage routing, or persist business state. All
  business facts and side effects stay behind explicit props and callbacks owned by the host.
- **Intentionally large-scale, not atomic-only:** Meowland deliberately builds a comprehensive
  component library rather than stopping at low-level atomic primitives. Elements (L0), interaction
  and record patterns (L1), and full workspace or domain compositions (L2) are all first-class
  public exports. Stopping at primitives would force every host application and AI coding agent to
  repeatedly rebuild complex interactions such as searchable tables, code viewers, lightboxes, and
  streaming agent transcripts from scratch.
- **Organized by capability domains:** Components are grouped by reusable capability rather than by
  a single product's page tree. Across Meowland's taxonomy, capability domains cover:
  - **Primitives and layout:** buttons, inputs, form controls, dialogs, popovers, cards, stacks,
    grids, pages, and navigation shells.
  - **Media:** asset cards, galleries, lightboxes, image previews, audio previews, and reference
    uploads (for example, the Studio media styles in
    [`studio-media.styles.ts`](../../packages/meowtail/src/theme/components/studio-media.styles.ts)).
  - **Content and inspection:** prose, Markdown, code blocks, terminals, Mermaid diagrams, search
    results, sources, and JSON trees.
  - **Workflow and agent interaction:** task lists, process steps, tool calls, reasoning traces,
    approvals, questions, prompt inputs, and `AssistantView`.
  - **Data and records:** tables, pagination, charts, stat strips, description lists, timelines,
    item groups, and resource cards.

  The authoritative member list and family tables live in
  [COMPONENTS.md](../../packages/meowtail/COMPONENTS.md).

## Pillar 2: Blocks Are Complete Scenario Compositions and Living Examples

A **Block** is a complete business-scenario program composed out of public Meowtail Components and
populated with realistic scenario data (stored under `packages/meowtail/blocks/`). If Components
are functions and expressions, Blocks are runnable programs that prove those expressions compose
cleanly to solve real user tasks.

Blocks serve two irreplaceable engineering purposes:

### (a) Integration verification

Unit tests and isolated single-component stories confirm that each component satisfies its local
contract, but real UI failures frequently appear only at component boundaries. Full-screen Blocks
expose:

- **Cohesion and hierarchy issues:** competing borders, double padding, mismatched typographic
  scale, or awkward visual weight when cards, toolbars, tables, lists, and headers share a screen.
- **Responsive and container-width friction:** horizontal overflow, clipped labels, cramped toolbars,
  or broken reflow across desktop, tablet, and mobile widths (verified by
  [`block-stories.spec.ts`](../../packages/meowtail/tests/browser/blocks/block-stories.spec.ts) at
  390 px, 768 px, and 1280 px).
- **Interaction and lifecycle conflicts:** competing scroll owners, focus restoration gaps, overlay
  stacking issues, keyboard shortcut collisions, and resource cleanup across composed parts — for
  instance, [`studio-01`](../../packages/meowtail/blocks/studio-01.tsx) exercising `Gallery`
  selection, `ReferenceUpload` object-URL creation and revocation, `AudioPreview`, and `Lightbox`
  navigation/dismissal in one coherent workspace.

### (b) A whetstone to refine components in reverse

Blocks are not passive downstream consumers; they are the primary pressure test that sharpens the
component library. Whenever building or reviewing a Block reveals friction, that friction is a
design signal for the layer below:

1. **Diagnose the friction:** Notice awkward glue code, manual observers, duplicated layout wiring,
   fragile callback orchestration, or custom CSS hacks needed to make the Block work.
2. **Sink the capability down:** Move the missing primitive, layout contract, responsive behavior,
   or theme rule into the underlying Meowtail component or `meowcss` token/style layer where every
   consumer benefits. For example, manual `ResizeObserver` and dual-DOM stacking logic inside
   [`dashboard-01`](../../packages/meowtail/blocks/dashboard-01.tsx) directly motivated designing
   single-DOM `Table narrow="stack"` in the
   [Host Semantics Protocol](../designs/2026-12-13-host-semantics-protocol.md), and Studio media
   requirements produced reusable components (`AssetCard`, `AudioPreview`, `Gallery`, `Lightbox`,
   `ReferenceUpload`) rather than burying markup and CSS inside `studio-01`.
3. **Simplify the Block:** Update the Block to consume the refined public API and delete the
   temporary workaround.

### Strict rule: Blocks must never decay into private-style mudballs

A Block is host code that demonstrates clean, idiomatic usage of Meowtail. It is **strictly
forbidden** for a Block to become a dumping ground for private styles or unshared implementation:

- **Do not** add private stylesheets or selector overrides targeting internal component DOM or class
  names to compensate for theme or layout gaps.
- **Do not** copy-paste or re-implement component structure, keyboard handling, or focus management
  inside a Block file.
- **Do not** hide unresolved design mismatches behind ad-hoc inline styles, arbitrary negative
  margins, or hard-coded magic dimensions.
- **Do** keep Blocks limited to public component imports, `ui` / token utilities where appropriate,
  typed scenario data, and explicit host-connection boundaries (`host` in
  [blocks/catalog.ts](../../packages/meowtail/blocks/catalog.ts)).

### Comparison at a glance

| Dimension         | Component                                                           | Block                                                                          |
| ----------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Mental model      | Function / expression                                               | Complete scenario program / living example                                     |
| Primary job       | Reusable UI structure, interaction, and themed rendering            | End-to-end user workflow composed from public components                       |
| Organization      | Capability domain (primitives, media, content, workflow, data)      | Real-world scenario (`studio`, `dashboard`, `chat`, `table`, `settings`, etc.) |
| Styling ownership | Owned by `meowtail` theme stylesheets and `meowcss` tokens          | Uses component styling and standard tokens; no private override stylesheets    |
| Backend / data    | Explicit props, signals, and callbacks; zero business coupling      | Representative static/in-memory scenario data with documented host boundaries  |
| Change trigger    | Shared capability need or friction surfaced by Blocks/consumers     | New scenario to validate, or simplification after sinking code into Meowtail   |
| Distribution      | Public npm exports from `meowtail` and its subpaths                 | Source files copied into host apps; indexed by `packages/meowtail/blocks/`     |
| Quality gate      | Unit contracts, public types, story matrix, theme/a11y verification | Story rendering (`block-<name>`), multi-width overflow/console checks, review  |

## Pillar 3: Showcase Organization Principles

The documentation site (`apps/docs`) and showcase surfaces (`apps/showcase`) make both layers
discoverable without conflating them.

1. **Organize Blocks by real-world scenarios:** Present Blocks under scenario-oriented categories
   (currently `Studio`, `Sidebar`, `Dashboard`, `Chat`, `List-detail`, `Table`, `Settings`, `Login`,
   `Status`, and `Docs` in [blocks/catalog.ts](../../packages/meowtail/blocks/catalog.ts)) and
   curated multi-view product suites (such as `Agent Console`, `Proxy & Gateway`, and
   `Release Workspace` in [apps/docs/blocks.ts](../../apps/docs/blocks.ts)). Navigation mirrors the
   problems builders actually recognize — not internal source directories or layer numbers.
2. **Keep showcase hosts thin:** `apps/showcase` and Meowbook stories supply scenario data and drive
   interactions; they never copy component implementations or invent private styling layers that
   belong in `meowtail`.
3. **Maintain bidirectional cross-referencing between Blocks and Components:**
   - **Block → Components:** Viewing a Block must list the public Meowtail components composed by
     that Block, with direct links to each component's reference page. Readers copying a Block can
     immediately inspect the contract and API of every building block it depends on.
   - **Component → Blocks:** Viewing a Component must list the Blocks that use and battle-test it in
     practice, with direct links to each Block's live preview or category anchor. Readers evaluating
     a component can immediately see how it holds up in real, composed pages alongside other parts.
4. **Derive cross-references from source, never duplicate tables:** The link graph must be computed
   at docs-build time from actual Block source imports and the typed block catalog so that adding,
   removing, or refactoring a Block never leaves stale documentation behind.

### Current state and alignment gap

The repository already fulfills the core structural foundations of this ADR:

- `packages/meowtail/blocks/catalog.ts` is the single typed source of truth for Block categories,
  titles, descriptions, host contracts, and file lists.
- `apps/docs/block-pages.tsx` organizes Blocks by scenario category and multi-view suites.
- `packages/meowtail/tests/browser/blocks/block-stories.spec.ts` checks every catalog Block at
  390 px, 768 px, and 1280 px.

One gap remains open as a follow-up for `apps/docs`:

- Today, [`apps/docs/catalog.ts`](../../apps/docs/catalog.ts) computes `usedIn` across Meowbook
  stories only for registered components that lack their own standalone story. It does not yet
  publish a full bidirectional Block ↔ Component index on every Block viewer page and every
  Component reference page. Closing that gap belongs in `apps/docs` as build-time derivation from
  Block imports.

## Consequences

### Positive

- Consumers and coding agents get rich, domain-capable components out of the box without
  re-implementing common interaction patterns in every app.
- Blocks act as an automated and human-readable integration suite that continuously guards visual
  cohesion, layout contracts, and real-world ergonomics.
- Sinking friction downward steadily reduces Block complexity while increasing the quality and
  consistency of shared components.
- Bidirectional navigation turns the docs site into a practical map: start from a scenario and drill
  into APIs, or start from an API and jump to real production-shaped compositions.

### Trade-offs and discipline required

- Reviewers must reject expedient Block-local CSS hacks or duplicated logic and instead schedule the
  underlying component refinement when friction appears.
- Growing a large-scale component library increases the responsibility to keep naming clear,
  contracts orthogonal, and overlapping components curated (governed by
  [COMPONENTS.md](../../packages/meowtail/COMPONENTS.md) and
  [CATALOG-CURATION.md](../../packages/meowtail/CATALOG-CURATION.md)).
- `apps/docs` must maintain build-time import analysis to keep Block ↔ Component cross-references
  accurate without manual upkeep.

## Alternatives Considered

1. **Minimal atomic-only library:** Ship only low-level primitives (buttons, inputs, dialogs) and
   leave media galleries, agent workflows, data tables, and document blocks to downstream apps.
   Rejected because every host product and coding agent would repeatedly rebuild the same complex
   accessibility, state, and theming contracts with inconsistent results.
2. **Blocks as frozen showcase demos with private CSS:** Allow Blocks to ship arbitrary custom
   stylesheets and local workarounds to make screenshots look polished quickly. Rejected because
   this conceals defects in Meowtail, teaches consumers brittle anti-patterns, and causes Blocks to
   rot into unmaintainable private-style mudballs.
3. **One-way or manually curated cross-references:** Maintain hand-written lists linking Components
   to Blocks. Rejected because manual lists drift whenever Blocks are refactored or added; import
   derivation in the docs build keeps both directions truthful.

## References

- [Meowtail component catalog](../../packages/meowtail/COMPONENTS.md)
- [Meowtail catalog curation](../../packages/meowtail/CATALOG-CURATION.md)
- [Blocks gallery design](../designs/2026-12-02-blocks-gallery.md)
- [Adaptive composition design](../designs/2026-12-12-adaptive-composition.md)
- [Host Semantics Protocol](../designs/2026-12-13-host-semantics-protocol.md)
- [Development checks](../development-checks.md)
