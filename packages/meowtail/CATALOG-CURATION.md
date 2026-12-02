# Catalog curation

Phase 4 keeps components with distinct jobs and retires the redundant add-action wrapper.
These choices describe the current exports. [Contract v2](CONTRACT.md) and the
[design corrections](../../docs/designs/2026-12-01-meowtail-ui-foundations.md#design-corrections)
change several of them; each section names its v2 target.

## Status markers

Use `StatusDot` for work and execution-step markers. Supply `status` from `WorkStatus` and choose
`variant="dot"`, `"glyph"`, or `"step"`. `returned` records an execution return without claiming
that the goal is complete. The marker is decorative and needs adjacent accessible status text.

Existing chat, timeline, work-card and resource carriers still have their earlier state vocabulary;
their adapters translate it at the dot boundary until those families migrate. For example,
`processing` maps to `running`, `danger` maps to `error`, and chat `complete` maps to `success`.
The source component or host remains responsible for the underlying fact.

## List entries: keep with distinct jobs

Use `Item` for a selectable or navigable item in a `SidebarContent`, menu, or other list, and for a
key/value or expandable detail row (`ItemLine` and `ItemPanel`) inside `ItemGroup` or alone as a summary.
Use `ResourceLink` for an actionable reference to an openable file, record, or artifact.

## Labels and filters: keep with distinct jobs

Use `Badge` for a short non-interactive label (a count, a category, a fact or, with
`variant="mono"`, a path), and a status carrier for work status. The host supplies
`onRemove` and the accessible label for a removable badge.

Use `Toggle` for a compact toggle or filter chip. A pressed-state prop or change callback gives
it a button. `pressed`, `defaultPressed`, and `onPressedChange` own the behavior, and
`data-pressed` exposes the current state to the theme. A plain Toggle renders as a span.

## Add action: remove

[Contract v2](CONTRACT.md) removes `AddButton`. Compose an add action directly.

```tsx
<Button>
  <Icon name="plus" />
  Add
</Button>
```
