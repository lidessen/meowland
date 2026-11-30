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

## Navigation, grouped disclosures, and presence

`NavigationRail` replaces the old rail family with composed parts. It keeps its
layout width, gives current-page semantics to the actual destination, and holds
keyboard expansion while focus moves between a shortcut and the revealed links.
`Accordion` uses native details and keeps closed panels mounted. Its selection
changes use the same cancelable event for controller, agent, and trigger actions.
`ChatStatus` writes `data-presence`. `ChatMessage` exposes its pending, streaming,
or error state on the message root and removes the marker on completion.

The integrated build passed public type checks, lint, format, bundle budgets,
and 1,221 Bun tests. The related browser suites passed 21 tests in Chromium and
8 in WebKit. The isolated NavigationRail candidate was also installed from local
tarballs and rendered through the public entry point in a separate application.

## Menus and hover surfaces

`Menu` and `ContextMenu` use the shared popup engine, with composed items and
submenus. Escape closes the active level and returns focus to its trigger. Tab
lets the browser continue outside the menu. Anchor items retain their native
activation behavior, and the context menu can reposition against a new pointer
location without remounting the collection.

`Tooltip` and `HoverCard` share pointer and keyboard handling as well as popup
placement. The tooltip permits pointer transit into its content, associates its
help with the trigger, and suppresses automatic opening from a touch tap.
Keyboard focus can still open it after the tap. `HoverCardCopy` owns copy
feedback and protects the host's active text selection.

The related integrated suites passed 74 tests in Chromium and 32 in WebKit.
The docs build produced 195 pages. The touch assertion uses each engine's
keyboard focus navigation in an emulated touch context. Real phone and screen
reader behavior remain unverified.

## Editable selections and field associations

`Autocomplete` submits free text. `Combobox` submits only a confirmed key
present among the enabled items and keeps the native select available in static
HTML. Both preserve native forms, editable input, IME composition, and virtual
listbox focus. The empty-string item is a valid key and stays distinct from no
selection. `Field` follows the authored id of the editable input or Select
trigger, including after a Signal changes and in reversed static sibling order.

The related selection and field suites passed 23 tests each in Chromium and
WebKit. The docs build generated 196 pages. The browser checks exercised the
script-free native control and submission of empty, edited, disabled, and
confirmed selections. Final package installation is part of the separate
pinned Blocks acceptance.

## Work status and composer recovery

`WorkStatus` supplies the vocabulary for work cards, lists, timelines, tool calls
and Assistant facts. `returned` records that an execution returned. TaskList counts
only items with explicit `success`. An unconfirmed tool result uses `unknown`, and
presence and chat message delivery retain their own attributes. The finite JSON
catalog validates the new status values.

A browser run found that the composer recovery story was changing a Button's DOM
property while its authored `disabled` prop stayed true. The story now drives the
public components from Signals, keeps the submitted text separate from the editable
draft, and restores focus through the mounted Button controller.

The related browser suites passed 29 tests in Chromium and 8 in WebKit. An
isolated consumer installed local tarballs and used the public exports to render
`returned` and `unknown`; the integrated Blocks install is checked separately.

## Tree selection and DOM state

`TreeView` keeps selection separate from the roving focus position. Single and
multiple selection support `null` and use the same cancelable request path for
pointer, keyboard, controller and authorized agent actions. An unavailable id is
filtered from the effective state without changing what the host owns. A collapsed
branch can keep its selected descendants, and the focused descendant moves to its
nearest visible ancestor.

The rendered component code no longer uses `data-state`. Tree options, expandable
rows, Assistant history, chart highlights, diagram results and live reasoning
write a presence attribute for each state. The affected Chromium suites passed
11 tests. The isolated TreeView suite passed in both engines. The integrated
WebKit run found a related confirmation focus return issue addressed in the
native Dialog preset work.

## Native dialog presets and composer suggestions

`Drawer` and `ImageLightbox` compose the native Dialog's presence, focus and
modal dismissal. Host and authorized agent requests share the cancelable path.
Backdrop clicks restore the trigger in both browsers, even when the browser does
not focus that button on pointer activation. ImageLightbox replaces the image
preview when its source changes while keeping the dialog and its focus intact.
Conversation attachment preview stays with the host.

Composer suggestions use the shared popup engine directly and size to the writing
surface with the anchor width variable. The listbox keeps virtual focus in the
draft and shares dismissal with the other positioned overlays. The old adapter
and its style selectors have been removed.

The integrated suites passed 54 tests in Chromium and 43 in WebKit. The WebKit
set covers the real confirmation trigger, backdrop dismissal at wide and narrow
viewports, nested Escape and dynamic images. It excludes the four clipboard tests
whose Playwright permission setup is unsupported in WebKit.

## Native boolean controls

Checkbox and Switch compose named parts around real checkbox inputs. Checkbox's
mixed value stays unchecked for native submission and validity. A user activation
selects it, and reset restores the original local state. Switch remains binary.
Field names the actual input while Table retains ownership of its selection
behavior through its own event path.

The integrated suites passed 19 tests in Chromium and 6 in WebKit, including
keyboard activation, the label and FormData, controlled refusal, readonly,
disabled fieldsets, reset, and confirmation behavior.

## Toolbar, segmented selection, and breadcrumbs

`Toolbar` discovers mounted native actions and gives them one tab stop while
allowing nested editing and choice controls to handle their own keys. `SegmentedControl`
composes the native RadioGroup, including validation and reset against the input's
current form owner. The two themes keep their own parts and leave the radio
state and browser behavior shared. Breadcrumbs use explicitly composed destinations
and mark the current location even when it remains an anchor.

The integrated related suites passed 28 tests in Chromium and 7 in WebKit.
They exercised native anchors, RTL and disabled radios, late form ownership,
and the combined toolbar and segmented keyboard path. The docs build produced
196 pages.

## Actionable records and summaries

Item, Stat, Entry and ResourceLink now compose their content and let the host
choose the native element using `render`. In a record list, a current destination
uses an anchor and a local selection uses a button, preserving browser navigation
and modifier keys. TaskWorkbench records the actual activation element. Returning
from a narrow detail pane restores that row even when the browser did not focus it
on pointer activation.

The related browser suites passed 11 tests in Chromium and 7 in WebKit, including
390px switching, focus restoration and the typography of standalone and embedded
entry pages. Meowpress's output snapshots cover the migrated entry compositions.

## Command palette

CommandPalette composes the native dialog and shared listbox. Search results
track live item attributes. A command runs inside the open dialog and can be
canceled before committing. While a command is pending, the palette suppresses
another activation. Failure is announced in the dialog. A successful run requests
closure, and a controlled owner can keep the palette open. That decision cannot
run the command again.

The integrated suites passed 44 tests in Chromium and 33 in WebKit. They include
short-screen scrolling, keyboard and touch operation, focus return, and state
updates when an item's id is unchanged. The full `meowtail/components` entry grew
from 564,980 to 565,499 gzip bytes. Its limit moves to 566,000 bytes for the new
command actions and public parts. The Button-only limit stays at 9,800 bytes.

## Navigation lists and catalog search

NavItem and NavList share one navigation behavior. A host supplies an actual
link or button, and sets the current location independently of activation. The
collapsed rail preserves accessible names for rich labels. Meowbook and the
docs catalog continue to filter through the composed slots.

The integrated browser sets passed nine tests in Chromium and nine in WebKit.
The docs build produced 196 pages. In the isolated delivery check, all four
affected registry blocks installed and typechecked. The shared navigation file
was installed once, and DocsShell rendered from the installed sources.

## Pagination requests

Pagination now sends button, controller and authorized agent requests through
one cancelable change callback. A cursor-based result only accepts adjacent
pages. Reducing a known total changes the displayed window without updating
the host's page. The preceding navigation and pagination additions bring
`meowtail/components` to 566,216 gzip bytes against a 566,500-byte limit. All three
pagination browser tests passed in both Chromium and WebKit. The full test suite
passed 1,252 tests.

## Native numeric controls

NumberInput uses an actual number field. The browser keeps incomplete input
while editing and validates the native form. The spinner preserves the native
step base and synchronizes reset without overwriting a newer edit. Slider uses a
native range input. The track and arrow keys use the same direction in RTL, and
WebKit touch release commits once even when the browser emits no change event.
The integrated browser suite passed 15 tests in Chromium and 10 in WebKit.

Compared with the pagination baseline, numeric controls add 2,347 gzip bytes
to the full entry and 2,309 bytes to the components entry. Their ceilings move
to 593,000 and 569,500 bytes respectively. The dedicated Button, chat, registry
and theme ceilings hold.

## Resize from an installed Workbench

The clean local consumer reproduced a ResizeObserver loop warning when WebKit
switched TaskWorkbench from 390px to a wide viewport. The workbench now applies
its pane change in the next animation frame. The live catalog exposed a second
writer in ChatComposer, so the composer also schedules height writes outside
observer delivery and observes changes in inline width. Both cancel pending
frames on unmount.

The repeated composition and composer checks passed 22 tests in Chromium. The
repeated composition checks passed eight in WebKit, including widening with a
focused row and preserving the search value.

## Composed metadata rows

MetaRow now composes facts and an optional progress part. A fact wraps with its
own separator, while the first visible fact suppresses the separator. Decorative
points come from the theme, so unstyled HTML contains no leading marker. A
progress part carries its own color and only renders for a finite value. The
registry host still owns changing metadata and retains its item nodes on update.

## Composer and Assistant requests

ChatComposer runs keyboard input, suggestions, controllers, and the authorized
agent actions through one cancelable draft request. A native form reset restores
the last accepted value under the control's ownership. A declined suggestion
leaves the current draft and selection intact. TaskComposer starters and mentions
use the same controller. Assistant exposes the same request details for its
draft, model, and reasoning state. JSON handlers receive a finite value, reason,
and source. Attachment cancellation releases newly created object URLs, and the
submitted snapshot owns its attachments until the host acknowledges it.
The main entry measured 593,295 gzip bytes against the revised 594,000-byte
budget. The other public entry and isolated Button budgets remained in place.

## Text entry, table and work records

Input and Textarea share one cancelable text control path for native editing,
controllers, agent requests, and form reset. Textarea preserves native form
ownership, its default text during HTML rendering, and the textarea element's
keyboard and selection behavior. Table notifies the host before sorting or
changing selection, including the mixed select-all state. WorkCard exposes
renderable content and status parts while keeping the canonical WorkStatus
available in the card's structure.

## Positioning references

Positioned content uses a single popup anchor contract for an element, a DOM
rectangle, a point, or a virtual reference supplied directly or by a getter.
The popup engine resolves geometry and observes the reference for placement
without changing the trigger used for dismissal, semantics, or focus. Context
menus still position at the opening pointer when one is present.

## Document structure and alerts

PageHeader, DialogHeader, and Section compose named headings, copy, and actions.
The ready-made Page builds its identity from the same PageHeader parts. Section
uses a mount-fixed declaration for a heading so nested sections have the
correct level even if a heading part is wrapped by host code. A section without
a heading passes the current level through. Native DialogTitle and
DialogDescription keep ownership of accessible IDs when styled by DialogHeader
parts. Alert priority owns the live-region role, independently of its visual
tone. Form errors use a single assertive region. These public parts bring the
main entry to 594,267 gzip bytes against a 595,000-byte budget.

## Keyboard shortcuts and content composition

Mounted command, menu, dialog, popover, and selection actions register chords
with the shared keyboard manager in their owning document. An active layer
owns its chords, inactive or disabled actions do not capture them, and the
normal action sees the initiating keyboard event. Selection items only
participate while their collection is open. Plain editing, composition, and
key repeat retain their native behavior.
When an authored anchor is a point, the popup still publishes its zero-width
geometry. The default listbox themes use the trigger width in that case so the
list remains readable.

AppBar, TimelineItem, ListRow, ProcessGroup, and OutputBlock now compose their
named content. The native details and summary remain the interaction for a
process. The output keeps the full copy payload and native scroll viewport
when the display folds the middle lines. SearchInput takes its accessible name
from its field label or native ARIA attributes.

The two entries that include the new keyboard manager and composition exports
measured 595,742 and 570,929 gzip bytes. Their budgets are 597,000 and 572,000
bytes. The isolated Button entry measured 9,431 bytes with its original limit.

The contract audit now recognizes the named Assistant props and distinguishes
mount-fixed item identities from live result data. Confirmation actions and
cancel parts take a Signal-backed result snapshot on activation and keep it
through asynchronous completion.

## Blocks at first paint

The Showcase batch inspector caught transient horizontal overflow on the
390px Tasks and Inbox canvases. TaskWorkbench now reads its connected width
after mounting and lets its columns shrink until that measurement takes
effect. Later observer-driven changes still write in the next animation frame.
AgentChat measures its own region and preserves the mounted conversation when
context is hidden. If focus was in the context, it moves to the draft or
conversation. The Agent Chat gallery preview sends a follow-up to its local
fixture, so it can exercise the same composer as an installed block.
