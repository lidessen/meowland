# Sidebar shell and focused pages

**Status:** accepted on 2026-12-03 after a challenger review (accept with changes; all required
changes are applied below). Reference: shadcn/ui `Sidebar` (`SidebarProvider`, `SidebarInset`,
`SidebarTrigger`, `collapsible`), as with the
[conventional component names](../../packages/meowtail/COMPONENTS.md).

The [Blocks gallery](2026-12-02-blocks-gallery.md) found three gaps that blocks now work around
by hand. This change closes them in Meowtail, so blocks stay compositions.

## The gaps

1. **The sidebar shell.**
   - `sidebar-02`, `sidebar-03` and `chat-02` place the sidebar beside the page with inline flex wrappers. They watch `matchMedia` and render the sidebar a second time inside a `Drawer` on narrow screens.
   - Rendering it twice duplicates ids such as `Menu id="sidebar-02-user"`. With a shared controller it would throw.
   - `ConsoleShell` (`sidebar-04`) swaps the sidebar for a bottom tab bar the same way.
   - `Sidebar`'s documentation leaves the narrow-screen layout to the host, so every host repeats this code.
2. **Focused pages.** `login-01` and `status-01` should sit in the middle of the available space.
   No primitive centers a page column on the block axis.
3. **Form width.** `settings-01` stretches its inputs across the whole content column.

## Decisions

### 1. Sidebar owns its shell

**Parts** (shadcn names):

| Part              | Role                                                                                                          |
| ----------------- | ------------------------------------------------------------------------------------------------------------- |
| `SidebarProvider` | The shell root: one `Sidebar` beside one `SidebarInset`. Owns the open and compact states and the controller. |
| `SidebarInset`    | The main region. It renders `main` by default (`render` changes it) and usually holds a `PageFrame`.          |
| `SidebarTrigger`  | A `Button` (`size="icon"`) that toggles the sidebar in its current presentation.                              |

**`Sidebar`** gains `collapsible: "offcanvas" | "none"`, default `"offcanvas"`.

- **offcanvas:** collapsing hides the sidebar. The `aside` gets `hidden`, so it is not only moved off-screen.
- **none:** cannot collapse. ConsoleShell uses it.
- Without a provider, `Sidebar` renders as it does today.

**Not in this change:**

- `collapsible="icon"` and `NavigationRail`. They are one job and get one later design that maps the rail's hover and focus overlay, pinning, section shortcuts, brand and dot markers. `sidebar-03` keeps `NavigationRail` for now.
- `variant`. The inset look already exists as `PageFrame variant="inset"`, placed inside `SidebarInset`.
- `side`. `Drawer` has no logical side yet.
- `SidebarRail`, the cookie that remembers the state, and a `useSidebar` hook.

**Open state:**

- `SidebarProvider` takes `open?: MaybeSignal<boolean>`, `defaultOpen` and `onOpenChange(open, details)`, using the contract's `ChangeDetails`.
- The sidebar carries the presence attribute `data-collapsed`, written through the shared helper, and the layout-valued `data-collapsible`. There is no `data-state`.

**Compact state:**

- The provider's inline size decides compact. It is not the viewport.
- The visual switch is a theme container query (`container-type: inline-size` on the provider), so static HTML at 390px shows no inline sidebar and nothing flashes before JS runs.
- The breakpoint is a theme value: 768px in the standard theme. There is no `compactBelow` prop, because no caller needs one.
- JS measures in a ref through `ownerDocument.defaultView.ResizeObserver`, like `RegionLayout`. It starts at `compact = false` and never touches `window` during setup.

**Narrow presentation (one mount):**

- The sidebar subtree is mounted once.
- When compact, the same `aside` is presented in place as a modal drawer: fixed, with a backdrop, focus trapped, and closing on Escape or a click outside. Focus returns to the trigger.
- The shared popup engine owns that behaviour, so the reasons match other popups.
- First, confirm that the engine can drive an element that is not a `<dialog>`. If it cannot, move the same `aside` node into the drawer's dialog, which keeps its descriptors and refs. Write down which mechanism was chosen.
- If the layout becomes compact while focus is inside the inline sidebar, focus moves to the trigger (precedent: `region-layout.tsx`).
- The drawer's accessible name is the Sidebar's `aria-label`.

**Drawer state:**

- The drawer has its own open state. It is not a public prop.
- It closes:
  - after a `SidebarMenuButton` is activated, with the new reason `item-press`, which is added to `PopupChangeReason` first;
  - when the host calls `controller.close()`, for example chat-02's "New chat";
  - silently when the layout stops being compact.

**Host-owned narrow layout:**

- `compactLayout: "drawer" | "none"`, default `"drawer"`.
- With `"none"`, the provider hides the sidebar when compact and renders no drawer.
- The host binds its own narrow navigation's `hidden` to `state.compact`.
- ConsoleShell puts its tab bar inside `SidebarInset` after the `PageFrame`, with the inset laid out as a column. Both layouts stay mounted, and the tab bar stays after the content in DOM order.

**Controller and state:**

- **Controller:** `createSidebarProviderController()` from the shared `defineController`.
  - Reads: `isOpen()`, `isCompact()`, `isDrawerOpen()`.
  - Writes: `open()`, `close()`, `toggle()`, each returning `boolean` and acting on the current presentation.
  - Agent actions: `open`, `close`, `toggle`.
- **Part state:** `SidebarProviderState { open, compact, drawerOpen }`, read-only Signals passed to the provider's `render`.

**`SidebarTrigger`:**

- It takes `render` and children, so chat-02 can use a history icon and its own name.
- Its default accessible name comes from `labels`.
- Wide: it has `aria-expanded` and `aria-controls` pointing at the sidebar. Compact: it is the drawer's trigger.
- `shortcut` is optional and off by default. It goes through `registerElementShortcut`, as `CommandTrigger` does, so a change reports `source: "keyboard"` and reason `trigger-press`.

**Docs:** update the `Sidebar` JSDoc and `COMPONENTS.md`, which say the narrow layout belongs to the host. Register the theme fragment and the parts.

### 2. Focused pages

`Page` gains `align: "start" | "center"`, default `"start"`, through a new `page.options.ts`
(`data-option-align`).

- `align` is the block-axis alignment of the page column. Stack's `align` is cross-axis.
- With `center`, the column fills the available block size and centers with `margin-block: auto`. A card taller than the space is not clipped at the top.
- It is for a page with one focused task: sign in, not found, an error, an empty workspace.
- `login-01` and `status-01` become `PageFrame > Page align="center"`. status-01's demo switcher centers with its content.

### 3. Form width

No new API. `settings-01` caps the form at the `content` measure (720px), not `narrow`, which is the
sign-in card measure. `Container` centers itself, so check in the browser that the form keeps the
start edge it shares with the header and the navigation. If it does not, cap the width at the
start edge instead.

## Changes in blocks

- **`sidebar-02` and `chat-02`:** they use `SidebarProvider`, `Sidebar`, `SidebarInset` and `SidebarTrigger`, and lose `matchMedia`, the second sidebar mount and the flex wrappers.
- **`sidebar-03`:** it keeps `NavigationRail`, but its shell uses `SidebarProvider` only if that fits without icon mode. Otherwise it stays as it is, and its `matchMedia` is recorded as waiting for the rail design.
- **ConsoleShell:** it uses the provider with `collapsible="none"` and `compactLayout="none"`. Its own breakpoint (680px) moves to the theme's 768px, which is an intended change.
- **`login-01` and `status-01`:** they use `Page align="center"`. `settings-01` caps its form.
- **Breakpoints:** they move from 640, 680 and 720 to the theme's 768. Collapsing on wide screens is new behaviour. The screenshot comparison lists both as intended.
- **Test:** no block uses `matchMedia` for the sidebar shell. sidebar-03 is the documented exception until the rail design.

## Checks

- **Unit tests:** the open state and `ChangeDetails`, the controller, the shortcut, `compactLayout`, and the compact switch driven by a resized container.
- **Browser tests, at 390, 768 and 1280:**
  - The drawer opens, traps focus, closes on Escape and returns focus to the trigger. An item closes it with `item-press`.
  - Static HTML at 390 shows no inline sidebar before JS.
  - Resizing from compact to wide closes an open drawer without an `onOpenChange` report and without losing focus.
  - With several providers on one page, only the topmost layer handles a shortcut.
- **The changed blocks:** screenshots against their current renders, with the intended differences listed.
- **Contract:** `contract-audit` stays clean (`legacy-state`, controller naming, liveness, literal `aria-label`). `CONTRACT.md` and the component docs describe the new parts.

## Implementation notes

**Narrow presentation: the same `aside` node moves into the drawer's dialog.**

The spike read the shared popup engine (`src/internal/popup.ts`) against an in-place `aside`:

- The `dialog` target is bound to `HTMLDialogElement`: it calls `showModal()` and `close()` and reads `open`. An `aside` has none of them.
- The `popover` target can show any element, but its `position()` always runs: it writes `position: fixed`, `inset: auto` and a computed `left` and `top` against an anchor, and sets `data-side`. A drawer at the start edge would have to fight those inline styles. The target also gives no native focus trap or backdrop modality; it relies on inert siblings.
- Making the engine skip positioning for a third presentation would change a layer that every popup shares, for one consumer.

So the provider uses the spec's fallback. It renders one `Drawer` as a leaf: an empty, always-mounted `DrawerContent` dialog. While the layout is compact, the provider moves the one `Sidebar` `aside` into that dialog and puts a comment marker where it was. When the layout stops being compact, the node goes back to the marker. The node is never rebuilt, so its refs, descriptors, ids and state survive. The drawer's open state, reasons, focus trap, Escape, outside press and focus return all come from the shared engine through `Drawer`.

Consequences recorded here:

- The `Sidebar` must be a static child of the provider (not returned from a Signal), because the renderer owns its original parent position.
- The inline `aside` and the dialog never exist at the same time, so ids are not duplicated.
- On a resize to wide, the provider moves the `aside` back before it closes the drawer. Focus inside the `aside` is restored to the same element, and the close reports nothing.
- `SidebarInset` also receives the provider state in its `render`, so a host can bind its own narrow navigation (ConsoleShell's tab bar) inside the inset.

**`sidebar-03` stays as it was.** Its wide presentation is a `NavigationRail`, an icon rail, and the
provider's `Sidebar` is a labelled `aside` that is either inline or in the drawer. Without
`collapsible="icon"` the provider has nothing to show beside the page on a wide screen, and hiding
the sidebar there would leave a trigger that toggles an element the reader cannot see. The block
keeps its phone drawer and its `matchMedia` query, now commented as waiting for the rail design, and
`tests/unit/blocks/block-source.test.ts` names it as the one block allowed to use `matchMedia`.

**`settings-01` caps the form at the start edge.** `Container` always centers itself: it writes
`margin-inline: auto` as structure, so inside the region beside the navigation the form would leave
a gap after the navigation column. The block caps the form's own `max-width` at the `content`
measure instead, which keeps the start edge it shares with the header and the navigation.

## Follow-up: icon mode replaces NavigationRail

Accepted by the maintainer on 2026-12-03. The first change left `sidebar-03` on `NavigationRail`
because icon mode was missing. This follow-up adds icon mode with shadcn's behaviour and retires
the rail, so there is one component for the job.

**`Sidebar collapsible="icon"`:**

- Collapsing narrows the sidebar to the icon column. `defaultOpen={false}` on the provider starts
  it as a rail.
- **Behaviour follows shadcn:**
  - The trigger, or the agent `toggle` action, expands and collapses it.
  - Collapsed items show their label in a tooltip.
  - The rail's hover and focus overlay expansion is not kept.
- **Collapsed presentation:**
  - `SidebarMenuButton` keeps its accessible name through its existing `aria-labelledby` and
    shows the label in the shared `Tooltip`. The tooltip does not add `aria-describedby` with the
    same text.
  - A menu button without a `SidebarMenuIcon` warns in development when its sidebar is
    `collapsible="icon"`.
  - `SidebarGroupLabel`, `SidebarMenuDescription`, `SidebarMenuMeta` and `SidebarSearch` are
    hidden.
  - `SidebarMenuBadge` shrinks to a dot on the icon, keeping its text as the accessible name.
    This covers the rail's `dot` markers.
  - `SidebarHeader` and `SidebarFooter` keep only their leading icon or avatar, by theme rule.
- **Compact:** still the drawer, fully expanded.
- **Rail mapping:**

  | NavigationRail                  | Replacement                                     |
  | ------------------------------- | ----------------------------------------------- |
  | `expanded`                      | provider `open` / `defaultOpen`                 |
  | brand                           | `SidebarHeader`                                 |
  | sections and section labels     | `SidebarGroup` and `SidebarGroupLabel`          |
  | section shortcut                | a `Kbd` inside `SidebarGroupLabel`              |
  | items, icon, label, meta, `dot` | `SidebarMenuButton` and its parts, badge as dot |
  | footer                          | `SidebarFooter`                                 |

- **Retire `NavigationRail`:** its parts, theme fragment, options, stories, fixtures and tests
  go away. Their coverage moves to Sidebar icon-mode stories and tests. The audit lists the
  retired names.

**Trigger placement:** blocks put `SidebarTrigger` at the start of the page header, before the
title, as shadcn does. This applies to `sidebar-02`, `sidebar-03` and `chat-02`.

**Checks:**

- Unit tests:
  - Icon mode state, the dot badge and the missing-icon warning.
- Browser tests, at 390, 768 and 1280:
  - Collapsed items keep their accessible names and show tooltips on hover and focus.
  - The trigger expands and collapses the rail.
  - The block-source test drops the `sidebar-03` exception, so no block uses `matchMedia`.
- Screenshot comparisons:
  - `sidebar-03` against its current render, at both widths.
  - `sidebar-02` and `chat-02` for the trigger move.

### Follow-up implementation notes

- **Collapsed state.** The provider exposes one derived `collapsed` Signal (inline, not in the
  drawer, collapsible not `"none"`, and closed). `Sidebar` writes `hidden` from it only for
  `"offcanvas"`; for `"icon"` it writes `data-collapsed` and leaves the aside in the layout. The
  theme sets the collapsed width from the control size and the sidebar padding.
- **Tooltip.** A `SidebarMenuButton` in an icon sidebar wraps its element in the shared `Tooltip`
  (`side="right"`), mounted once and disabled while the sidebar is expanded. Whether it is an icon
  sidebar is read at setup, like `collapsible`. The tooltip text is the label element's text,
  read when the pointer enters or the button takes focus, so a label that changes later shows
  its new text the next time. The button keeps its own `aria-describedby` (descriptions only);
  the tooltip is not added to it.
- **Dot badge.** The badge is the same element, restyled: an 8px dot on the icon corner whose
  text is clipped, not removed. Its color follows a toned `Badge` child (`warning` uses the
  warning status color, anything else the accent), through `:has()` on the badge's own tone
  option, so there is no new prop.
- **Header and footer.** The theme hides every child after the first, so the icon or avatar must
  be the first direct child. A footer that is a single wrapper element is not reduced. In an icon
  sidebar the footer is a flex row like the header, so an avatar and a name sit side by side.
- **Rail mapping.** The section shortcut became a `Kbd` inside `SidebarGroupLabel`, which is
  hidden when collapsed, so a collapsed sidebar shows no section headings. The rail's accent bar
  and divider are gone; the current item uses the sidebar's selected fill.
- **Blocks.** The trigger is the first child of `AppBar`, before `AppBarIdentity`. `sidebar-03`
  starts collapsed (`defaultOpen={false}`); its catalog title and story copy now say icon
  sidebar. The block-source test checks the trigger placement.
