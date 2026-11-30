# Catalog curation

Phase 4 keeps components with distinct jobs and retires the redundant add-action wrapper.
These choices describe the current exports. [Contract v2](CONTRACT.md) and the
[design corrections](../../docs/designs/2026-12-01-meowtail-ui-foundations.md#design-corrections)
change several of them; each section names its v2 target.

## Status markers: keep with distinct jobs

Use `StatusDot` for a work or connection status, with a halo when it leads a surface. Its
current states are `processing`, `success`, `returned`, `warning`, `danger`, `unknown`, and
`idle`. Map concepts such as ready or active to the state that matches the host's facts.

Use `StateDot` for execution-step progress: `done`, `warning`, `ongoing`, `error`, or `idle`.
`ongoing` shows a spinner; `appearance="step"` gives `done` a checkmark. Both markers are
decorative and need adjacent accessible status text.

Under contract v2 the two merge into one `StatusDot` with `status` from the shared `WorkStatus`
vocabulary (which keeps `returned`) and `variant: "dot" | "glyph" | "step"`; the separate
vocabularies and `StateDot` are removed.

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

`AddButton` is a thin convenience wrapper that is still exported today. Under
[contract v2](CONTRACT.md) it is removed outright, with no deprecation period, and its callers
compose the action directly:

```tsx
<Button>
  <Icon name="plus" />
  Add
</Button>
```
