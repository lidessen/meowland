# How components fit their host

Design proposal for Meowtail, December 12, 2026. The grouped rows, docs view switcher and
card table placement below are implemented examples.

Use [Describe a composition](../../packages/meowtail/AUTHORING.md#describe-a-composition)
for the vocabulary, conflict rules and translation to theme roles. The notation is for
briefs and reviews. The JSX example uses the `ItemGroup` variant. The JSON catalog remains unchanged.

In review, one reader described a request row as inset because the text starts inside the
row. Another described the same row as flush because its highlight reaches both sides.
Separate `paint` from `start`. A single term such as "joined" also leaves the divider and
width unspecified. [Radix Inset](https://www.radix-ui.com/themes/docs/components/inset)
illustrates choosing the edges that content can reach.
[Chakra Group](https://chakra-ui.com/docs/components/group) distinguishes attaching peers
from growing to fill space. Meowtail describes these decisions separately and maps them to
the nearest supported placement.

## Start with the object a person sees

In the [request inspector](../../packages/meowtail/blocks/list-detail-05.tsx), selecting a
request used to reveal four rounded corners inside a continuous list. In the
[rules workbench](../../packages/meowtail/blocks/table-03.tsx), the selection ended just
before the checkbox. Both screens use the same theme. The first lost a style rule and the
second put selection on a smaller object than the one the reader was inspecting.

Decide which parts describe one object, which objects are peers and which controls operate
independently. The **host** is the nearest region that assigns a child a place. It knows
which edges that place touches, where text should start and what can grow or scroll.
The **child** knows what it must keep for reading and interaction. The **theme** draws the
result using its own spacing, control, surface and state roles.

This extends [the layout rules](2026-12-01-meowtail-ui-foundations.md) and the
[surface ladder](../../packages/meowtail/AGENTS.md#surface-ladder). A shared palette can
coordinate colors. Composition also has to coordinate who draws each edge.

## What belongs to the host

| Relationship           | Host responsibility                                            | Child responsibility                                                                                |
| ---------------------- | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Independent objects    | Allocate space and the gap between peers.                      | Keep a recognizable surface when the object needs one.                                              |
| Content on one surface | Supply one background, perimeter, elevation and reading inset. | Give up duplicate decoration. Keep meaningful fills such as code, selected rows and invalid fields. |
| Adjoining parts        | Assign the shared divider once. Round exposed corners only.    | Fill the allocated area up to the seam. Preserve internal spacing and action targets.               |
| A control in a group   | Set alignment, the local density and how peers wrap.           | Use the matching control size. Keep the field edge, target, feedback and keyboard behavior.         |

These relationships apply locally. A rule row shares the list's perimeter and still contains
an independent checkbox. An inset navigation item can have four visible corners. A row that
touches both sides of a continuous list has no exposed corners in the middle. At the ends
the list supplies the outside curve. Changing selection never changes that geometry.

### Distinguish the painted area from the reading edge

The [Recent orders card](../../packages/meowtail/blocks/dashboard-01.tsx) puts a
[Table](../../packages/meowtail/src/theme/components/table.styles.ts) inside padded
[CardContent](../../packages/meowtail/src/theme/components/card.styles.ts). At a 1440 px
viewport the first value started 15 px past the title in both Standard and Iris. The table
scroller added a 1 px border and the cell added a 14 px inset.

Removing both aligned the text but left the heading against the start of its gray fill.
The better experiment let header and row backgrounds span the card. The title and the first
cell each used the same inset from the perimeter, 24 px in Standard and 16 px in Iris.
The measured difference was zero in both themes. These values describe the experiment.
Use the host's spacing role in the implementation.

That zero offset describes only one alignment choice. In a summary, readers can group
the table by its outline. Extending every divider to the card edge interrupts the gutter
and makes the remaining space above and below feel uneven. [Recent orders](../../packages/meowtail/blocks/dashboard-01.tsx)
now uses `CardContent paint="inset"`. The title, header fill and dividers share an edge.
The cells have a second, consistent reading edge. The card supplies the frame. When the
columns no longer fit, the host presents all four facts together in each order.

[System status](../../packages/meowtail/blocks/system-status.tsx) and
[Action definitions](../../packages/meowtail/blocks/definition-catalog.tsx) keep
`paint="flush-inline"`. These tables use the card width for comparing records.
First and last cell insets come from the same `space.panel` as the title. A selection column
aligns the control with the title and budgets additional width in the minimum scrollable width.

These are three supported combinations of frame and paint. One host option selects the
combination. Separate switches would also allow a framed table with flush edges and would
require deciding which frame wins. The default `contained` still preserves an independent
table within the gutter. See the [mapping for authors](../../packages/meowtail/AUTHORING.md#choose-which-edges-align-in-a-card).

### Separate selection, focus and action

Selection identifies the object being inspected. Focus identifies the next keyboard target.
Hover previews a possible action. An error describes the record. All four can coexist.

- In Requests the group uses `variant="inset"`. The button occupies the entire row.
  Its highlight uses `space.group` on both sides and `radius.row` at the corners.
  The theme paints a separate layer behind the existing content. The keyboard ring follows
  that layer and Tab can focus another row without moving selection.
- In Rules the default continuous group divides adjacent rows and the selected fill reaches
  both sides. Its content button chooses the record and its
  sibling checkbox changes enablement. Only the focused control gets a ring.
- The docs view switcher indicates the current view with an underline. It leaves the strongest
  filled action available for a command. A segmented control can still use its own thumb.

The [theme assembly](../../packages/meowtail/src/theme/index.ts) emits the group after the
item. Both use zero-specificity part selectors. Previously the standalone item's later
border shorthand erased the divider and its radius rounded the selection. Check the final
computed style with a row selected. A neutral row on an identical background hides the error.

### Fit the actual allocation

The parent assigns tracks, gaps and a bounded height when needed. The child first uses
intrinsic layout, then responds to its container for a change in structure. In a tight pane,
wrap a toolbar as coherent groups, move secondary request facts to a second line and keep
comparable values aligned. A table that must preserve column relationships can scroll locally.
Keep one owner per scrolling direction within a region. Resizing should preserve focus, the
selected record, drafts and reading position.

Density sets the local rhythm. Control size determines the minimum target. Available width
determines reflow. A narrow pane inside a desktop window should behave like an equally wide
pane on a phone given the same input capabilities and content. Keep text legible and honor
touch targets. Docs preview zoom is independent of these decisions.

## How far automatic adaptation should reach

1. Use the existing part relationship where the structure is unambiguous. Direct Item children
   of ItemGroup already express a continuous list. No caller needs to turn off each radius.
2. When two intentions fit the same tree, let the host choose once for a named slot. For
   example, CardContent can give a direct Table the full width. Keep other children inset. An explicit independent object keeps its
   frame and must receive a compatible allocation.
3. Match the receiving root in the theme and style its own parts. Keep the relationship local
   to that root. Continue to inherit ordinary typography, theme and density within their scopes.
   Use live CSS for allocation changes. Bind changing semantic state through existing signals.
4. End the relationship at the receiving object. A cell, overlay, independent region or foreign
   component can establish its own. A wrapper with unknown geometry keeps its defaults.

An independent review tested a card containing a stack of help text and a table with a code
block in a cell. A flag inherited through the subtree would grant the table edges the stack
may have already inset, then strip the code block of a useful fill. A JSX context can cross
arbitrary wrappers and inherited CSS properties can cross a style boundary. Neither mechanism
consumes a value once. Limit the first implementation to explicit part relationships.
Keep the current [Card depth behavior](../../packages/meowtail/src/components/card.tsx)
for compatibility. Depth alone cannot tell whether nested objects are independent.

## Card and table checks

Independent review identified two limits. An embedded card has no padding to give back,
so extending a table there would overflow. A selectable table reserves a fixed track,
so increasing its start inset alone would crowd the checkbox. The theme checks for a
padded card and extends the track when needed. This also keeps the unavailable message
and empty state in the same slot without a special layout.

Use the [interactive table](../../packages/meowtail/stories/table.stories.tsx) to switch
paint while a file is selected. In the [boundary fixture](../../packages/meowtail/tests/fixtures/card-table.stories.tsx),
the second row contains a table. Selecting the outer row once colored the inner cells too.
Each row now paints its own cells. The inner table retains its own frame and dividers,
and a code sample retains its fill. Check both reading edges at the corresponding ends of
the scroll range. The first cell starts at the title when scrolled to the beginning.

The next placement to test is Toolbar with SearchInput. Check whether the density scope
already supplies enough control sizing before adding a new option.

## Release workspace checks

The [six Atlas screens](../../packages/meowtail/stories/release-workspace-blocks.stories.tsx)
use local events and records. The suite follows the site theme until the reader picks
a preset. Try Iris and Journal at 320, 390, 720 and 1120 pixels of available width.

| Screen             | Exercise                                               | Check                                                                                 |
| ------------------ | ------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| Agent transcript   | Open a source, edit the draft, then ask a follow-up.   | The earlier disclosure and the draft survive the next event.                          |
| Tool execution     | Expand the long command, then retry the failed check.  | The command scrolls locally. The output and status agree.                             |
| Approval           | Write a comment and cancel confirmation, then submit.  | Cancel keeps the draft. Confirmation replaces the actions with a receipt.             |
| Document blocks    | Deselect the middle of a range and reorder paragraphs. | Only exposed ends are rounded. Text stays aligned and selection follows identity.     |
| Database workspace | Inspect one record, check another and edit a status.   | Escape closes the editor and returns to its trigger. Checkmarks stay independent.     |
| Document assistant | Change a paragraph while reviewing its rewrite.        | Applying stale text is blocked. A fresh suggestion applies to its original paragraph. |

### Reading a conversation beside a document

In the [transcript](../../packages/meowtail/blocks/chat-05.tsx), the host gives the message list
and composer the same inline inset and maximum reading width. The conversation owns scrolling
and the composer stays outside it. At 840 px of available width the document has room beside
the conversation. Below that threshold switch panes in place. Keep the focused editor visible
when the host narrows, and retain each pane’s draft, scroll position and disclosures.

| Intent                         | Compose                                                                                  | Check                                                                                               |
| ------------------------------ | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Show the work behind one reply | Put `Reasoning` and row-density `Tool` in `ChatProcess`. Use a single stack for spacing. | The first letters of the labels and the expanded summary share an edge. Icons keep their own state. |
| Read a draft as a page         | Put `Markdown` directly in `Prose` inside the document pane.                             | Document headings step down the theme’s type scale. The same Markdown in a message stays compact.   |
| Review an optional change      | Keep the `Callout` beside the document text and outside the Markdown source.             | Copying the file includes only accepted text. Editing and previewing keep the source intact.        |

### Selection and scrolling

Two counterexamples determined the scope. Removing corner radii alone left the row borders
and highlight insets visible as seams. In range mode the paint extends over the transparent
borders at each join. A hidden or framed sibling breaks adjacency. A bottom spacer after the
last message still left earlier tool records under the floating button. The optional placement
instead reserves the button's measured height, with the same scroll owner and return action.
The standalone button and AssistantView keep their existing contracts.
