# Native Dialog, declared agent actions, and output scrolling

The [UI Foundations plan](../designs/2026-12-01-meowtail-ui-foundations.md) moves
families onto shared contracts in stages. This stage exercises the contracts on
native dialogs, host-authorized actions, and streaming output.

- `Dialog` uses native `show()` and `showModal()` on the same element. It defaults
  to modal, lets a controlled owner refuse changes, and returns native form
  submit values through the controller. It replaces the public `Modal` family.
  `RiskConfirmation` still uses a private compatibility implementation pending
  its `AlertDialog` migration. Native Dialog currently closes immediately.
- The bridge exposes the controller actions declared by a mounted component.
  The host's `authorize({ action, target })` can require explicit confirmation.
  After authorization, the bridge compares the target snapshot and bound action
  before committing. The bridge filters the radio group's implementation inputs
  while preserving actions on native elements supplied by the host. It redacts
  accessible names and values in explicitly secret subtrees.
- `CodeBlock`, `OutputBlock`, and `TerminalBlock` share `ScrollArea`. Terminal
  output keeps following while the reader is at the end, and stops following when
  the reader scrolls away. Resize distinguishes a reader move from the browser
  clamping the scroll position after content shrinks. Announcements for copying
  come from the shared live region.
- `NativeSelect` keeps the browser's select element and form behavior. See its
  [clean-consumer receipt](2026-12-01-native-select-local-consumer.md).

Validation covered the workspace build, type contracts, formatting, linting,
1,198 Bun tests, and the bundle budgets. Chromium passed 68 targeted Meowtail
browser tests and all 18 Meowbook capture tests. The native Input reset test passed
in Chromium and WebKit. The equal-width Assistant reading anchor and ScrollArea
matrix also passed in both engines in isolation. The English-only scan found
only the two approved Meowslides test fixtures.
