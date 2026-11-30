# Meowtail family integration

This implementation stage covered the following parts of the
[UI Foundations plan](../designs/2026-12-01-meowtail-ui-foundations.md).

- `Select` replaces `ChoiceSelect` with a composed listbox. The authored `items`
  data supplies the same values to the visible parts and native form carrier.
  Empty string remains a valid item key. `null` means no selection. This stage
  also preserves the author's inline width when the popup positioner temporarily
  owns width, including a `!important` declaration.
- `AlertDialog`, `RiskConfirmation`, and `ToastRegion` share each runtime's
  mounted `OverlayHost`. Confirmation requests settle in order. Notifications
  wait until the native modal permits interaction, then run their own timer.
  Async actions keep their surface and focus on failure and announce the error
  through a live region in that dialog when it participates in the top layer.
- `FieldControl` labels one native control, including the visible Select
  trigger. Authored IDs and live help resolve after sibling traversal in static
  HTML. Browser validation covers label focus, changing messages, draft
  retention, and the registry's FormCard rendered in Meowbook.
- `Tabs` composes the list and panels. Authored IDs determine their references,
  and the shared focus engine reads the mounted order. Inactive panels retain
  their DOM and draft values.
- The scroll-owning `PageFrame` and `RegionLayout` and the Assistant history,
  activity, and work regions attach the same scroll engine to their existing
  nodes. Content-owner mode hands the region back to the host. History can
  now reach the first entry even when its contents exceed the viewport.

The workspace build, public types, lint, format, bundle sizes, and 1,218 Bun
tests passed. Targeted Playwright suites passed 120 tests in Chromium and 33 in
WebKit. The docs build produced 185 pages. The language check found only the
two approved Meowslides fixtures.

The native Dialog closes immediately. A separate browser probe found that an
`allow-discrete` CSS transition can retain the outgoing visual surface in
Chromium while WebKit hides it immediately. Actual assistive-technology
announcements and real phone keyboard behavior remain unverified.
