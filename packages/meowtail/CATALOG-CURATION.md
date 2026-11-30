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

Use `Item` for a selectable or navigable item in a `NavList`, menu, or other list. Use
`ListRow` for a key/value or expandable detail row inside `ListGroup` (or alone as a summary).
Use `ResourceLink` for an actionable reference to an openable file, record, or artifact.

## Labels and filters: keep with distinct jobs

Use `Badge` for a non-interactive count; under contract v2 a status always goes through a
status carrier, never a `Badge`. Use `Tag` for a categorical or
metadata label; under contract v2 counts belong to `Badge` and `Tag` drops `kind: "count"`. A removable tag needs a separate host-provided removal action; `Tag` does not
currently expose an `onRemove` prop.

Use `Pill` for an interactive toggle or filter chip. Pass `onClick` for a button and control
its selection with `active`; the component exposes `data-state="active"` or `"inactive"`.
Without an action it renders a non-interactive span. Under [contract v2](CONTRACT.md) its
migration replaces `active` with `pressed` / `defaultPressed` / `onPressedChange` and the state
attribute with `data-pressed`.

## Add action: remove

[Contract v2](CONTRACT.md) removes `AddButton`. Compose an add action directly.

```tsx
<Button>
  <Icon name="plus" />
  Add
</Button>
```
