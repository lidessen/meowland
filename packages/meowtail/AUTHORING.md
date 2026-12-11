# Authoring components the Meowland way

This guide is for application authors who know shadcn/ui and Tailwind. It shows how to write a
component with MeowJSX, style it with the Tailwind classes you already write, address its parts
with MeowCSS, and use Meowtail's built-in theme values.
The worked examples have typechecked counterparts in
[tests/fixtures/authoring](tests/fixtures/authoring/), and
[authoring.test.tsx](tests/unit/theme/authoring.test.tsx) renders them and audits their styles.

Library contributors also follow [AGENTS.md](AGENTS.md).

## Step 0: use what exists

Most shadcn components already exist here with the same anatomy. Reach for these before writing
anything:

| shadcn/ui                                                                         | Meowtail                                                                                            |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Button                                                                            | `Button` (`variant`, `tone`, `size`; `size="icon"` for icon-only)                                   |
| Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter, CardAction | the same names                                                                                      |
| Badge                                                                             | `Badge`, `Toggle`                                                                                   |
| Alert                                                                             | `Alert`                                                                                             |
| Dialog, AlertDialog, Sheet                                                        | `Dialog`, `RiskConfirmation`, `Drawer`                                                              |
| Tabs, ToggleGroup                                                                 | `Tabs`, `SegmentedControl`, `RadioGroup`                                                            |
| Input, Textarea, Select, Checkbox, Switch, Slider, Label + FormField              | `Input`, `Textarea`, `NativeSelect` / `Select`, `Checkbox`, `Switch`, `Slider`, `Field`, `Fieldset` |
| Tooltip, Popover, HoverCard                                                       | `Tooltip`, `Popover`, `HoverCard`                                                                   |
| DropdownMenu, ContextMenu                                                         | `Menu`, `ContextMenu`                                                                               |
| Separator, Skeleton, Avatar, Accordion, Table, Breadcrumb, Progress               | the same names                                                                                      |
| Sonner / Toast                                                                    | `Toast`                                                                                             |
| Sidebar                                                                           | `SidebarContent`, `Sidebar collapsible="icon"`                                                      |
| Kbd, Spinner, AspectRatio, Empty                                                  | `Kbd`, `Spinner`, `AspectRatio`, `Empty`                                                            |
| `flex gap-*`, `grid grid-cols-*`                                                  | `Stack`, `Inline`, `Grid` with `gap="group" \| "section" \| "panel"`                                |
| `<p className="text-muted-foreground text-sm">`                                   | `Text variant="secondary" \| "caption" \| "eyebrow"`                                                |
| `prose` (typography plugin)                                                       | `Prose`                                                                                             |

Write a component when the library does not have its shape. Business components such as a plan
badge, a stat card or a settings row belong to the host.

## The translation

| shadcn + Tailwind                       | Meowland                                                                                            |
| --------------------------------------- | --------------------------------------------------------------------------------------------------- |
| A function component that re-renders    | An ordinary function whose setup runs once per mount; bound Signals carry later updates             |
| `data-slot="card-title"`                | `meta.parts` and `ref={context.parts.title}`                                                        |
| `cva({ variants })` + `VariantProps`    | `defineOptions` + `meta.style: defineStyleProps(...)`, `ThemedProps` and `options.when(...)` in CSS |
| Utility classes in `className`          | The same classes; `createMeowtailTheme` compiles them at runtime with Tailwind's own compiler       |
| The Tailwind scale                      | Tailwind's scale; shadcn color names, type sizes and radii resolve to Meowland tokens               |
| `dark:` variants                        | Work as written; color tokens already carry light/dark pairs, so most classes need none             |
| `hover:`, `focus-visible:`, `disabled:` | Work as written; component parts keep their own state rules                                         |
| `cn()`                                  | `cn` from `meowtail/theme`: `clsx` plus `tailwind-merge`, and it accepts `ui` values                |
| Radix primitives                        | Meowtail's behavior components; native elements first for a new primitive                           |
| Tailwind preflight                      | Meowland's preflight, inside a Meowland theme root                                                  |
| A lint plugin for class names           | `auditCSS(fragment, standardAuditRules)` checks painted values                                      |

## Components and parts

A component is a function with static metadata. The second argument supplies that mount's lifecycle
and finite part bindings. MeowJSX reads the function’s `meta` when it first renders it.

```tsx
import { h, type Context, type Props, type RefBinding } from "meowjsx";
import type {} from "meowjsx/web";

interface StatCardProps extends Props {
  label: string;
  value: string;
  ref?: RefBinding<HTMLElement>;
}

export function StatCard(
  { label, value, children, ref, ...props }: StatCardProps,
  context: Context<typeof StatCard>,
) {
  return (
    <section {...props} ref={[context.parts.root, ref]}>
      <p ref={context.parts.label}>{label}</p>
      <strong ref={context.parts.value}>{value}</strong>
      <div ref={context.parts.delta}>{children}</div>
    </section>
  );
}
StatCard.meta = {
  name: "app-stat-card",
  parts: ["root", "label", "value", "delta"],
} as const;
```

Part bindings preserve component identity and original props before mounting. They add no wrapper
or component instance. A ref array can also contain local callbacks, nested forwarded refs and
false/nullish omissions. Callbacks run in order, and their synchronous cleanups run in reverse order.
Static HTML reads part identity without invoking callbacks.

Setup still runs only once. Type a changing prop as `MaybeSignal<T>` and pass the Signal through to
its text, attribute or child binding. An event handler reads the live value with `unwrap` or
`.value`. A setup-time `unwrap` reads once and does not make a plain variable reactive.

## Wiring

Install the style-props adapter and assemble application styles into a Meowtail theme.

```ts
import { createRuntime } from "meowjsx";
import { createMeowtail } from "meowtail";
import { defineMeowtailTheme } from "meowtail/theme";
import { mountStyles } from "meowcss/web";

const runtime = createRuntime({
  plugins: [createMeowtail()],
});
const appTheme = defineMeowtailTheme({
  styles: [planBadgeStyles, statCardStyles, listRowStyles],
});
const removeStyles = mountStyles(document, appTheme.cssText);
```

Import the components your view renders. The style adapter reads their metadata from the part
descriptors. Prefix host names with an application name (for example, `app-badge`). If the same
runtime encounters two different component functions with the same name it throws. To swap a
function deliberately, call `runtime.replaceComponent(original, replacement)`.

`defineMeowtailTheme` keeps the foundation first, Meowtail's component rules (and any families
passed in `families`) before host fragments, and the shared utility sheet last. Part descriptors use zero-specificity selectors; complete rules
retain their ordinary specificity. Class order in `cx` does not override stylesheet order.

## Tailwind utilities

Styling needs no CSS file. Reach for each layer only when the one before it does not say it:

1. A component and its props: `Card`, `Stack gap="section"`, `Text variant="secondary"`,
   `Button variant="outline"`. They carry the theme's materials, states and density.
2. `ui` values for a typed theme role on an element: `className={ui.p.panel}`.
3. Tailwind classes as glue between components and for one-off adjustments: layout
   (`md:grid-cols-2`, `min-w-0`), a local spacing or width change, a shadcn color.
4. `css` with parts, only when writing a theme or a reusable component family.

Do not rebuild a component out of utilities: `rounded-xl border bg-card p-6` on a `div` is a
`Card` that has lost its title, density and dark surface.

Tailwind classes go in `className` the way shadcn code writes them. `createMeowtailTheme` loads
Tailwind's compiler (the `tailwindcss` package's JavaScript API, not a build step), collects the
classes elements render with, including classes bound through Signals, and keeps their CSS in one
`<style data-meowtail-tailwind>` per document. Await `ready` before the first render so utilities
do not arrive a frame late:

```tsx
import { createRuntime } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  createMeowtail,
  meowtailComponents,
  Text,
} from "meowtail";
import { cn, defineMeowtailTheme } from "meowtail/theme";
import { createMeowtailTheme } from "meowtail/web";

const nearLimit = true;
const theme = createMeowtailTheme({ theme: defineMeowtailTheme() });
const runtime = createRuntime({
  plugins: [createMeowtail(), theme],
});
await theme.ready;

createWebRenderer(runtime).render(
  <Card>
    <CardHeader>
      <CardTitle>Usage this month</CardTitle>
    </CardHeader>
    <CardContent className="grid gap-4 md:grid-cols-2">
      <Text variant="secondary">812 of 1,000 runs</Text>
      <Button className={cn("w-full md:w-auto", nearLimit && "bg-destructive")}>Upgrade</Button>
    </CardContent>
  </Card>,
  document.querySelector("#app")!,
);
```

The shadcn color names map to Meowland tokens, so a class follows the theme, its density and its
color scheme without a `dark:` variant:

| Class name                                               | Token                                                                                             |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `background`, `foreground`                               | `surface.canvas`, `ink.primary`                                                                   |
| `card`, `popover` (and `-foreground`)                    | `surface.raised`, `surface.overlay`                                                               |
| `primary`, `primary-foreground`                          | `action.primary`, `action.onPrimary`                                                              |
| `secondary`, `muted`, `muted-foreground`                 | `surface.fill`, `surface.fill`, `ink.secondary`                                                   |
| `accent`, `accent-foreground`                            | `state.hover`, `ink.primary`                                                                      |
| `destructive`, `destructive-foreground`                  | `action.danger`, `action.onDanger`                                                                |
| `border`, `input`, `ring`                                | `line.edge`, `line.control`, `state.focus`                                                        |
| `text-xs`, `text-sm`, `text-base`, `text-xl`, `text-2xl` | `type.caption`, `type.body`, `type.title`, `type.heading`, `type.pageTitle` with their line boxes |
| `rounded-xs` … `rounded-2xl`                             | `radius.xs` … `radius.xxl`                                                                        |
| `font-sans`, `font-mono`, `shadow-xs`, `shadow-sm`       | `type.sans`, `type.mono`, `shadow.field`, `shadow.action`                                         |

Everything else (spacing, sizing, layout, the color palette, arbitrary values such as `w-[240px]`)
is Tailwind's default theme. `dark:` matches a `data-meowcss-color-scheme="dark"` region, and an
`auto` region under a dark system preference. Utilities come after the theme's rules at equal
specificity, so `p-4` on a `Button` replaces its padding.

`cn` joins classes like shadcn's helper and returns a string: later utilities replace conflicting
earlier ones (`cn("p-2", "p-4")` is `"p-4"`), and `ui` values join by class name. Use `cx` from
`meowcss` when the result must also expand inside a theme rule.

Pass `tailwind: false` to `createMeowtailTheme` to leave utilities without CSS. Static output does
not mount the plugin: create `createTailwind()`, render with it, await its `ready` and inline its
`cssText()` as a `<style>` after the theme's. If Tailwind cannot load, `ready` still settles, one error is
logged and components keep their theme.

## Class values and theme rules

`ui` is Meowtail's built-in catalog. A value carries both a CSS class and its declarations, so it
works on an instance and inside a theme rule:

```tsx
import { cx } from "meowcss";
import { ui } from "meowtail/theme";

const panel = cx(ui.p.panel, ui.bg.raised, ui.radius.xl);
<div className={["host-panel", panel]} />;
```

```ts
import type { StatCard } from "./stat-card";
import { css, parts } from "meowcss/meowjsx";
import { cx } from "meowcss";
import { ui, uiTokens } from "meowtail/theme";

const card = parts<typeof StatCard>("app-stat-card");
export const statCardStyles = css`
  ${card.root} {
    ${cx(ui.surface.raised, ui.p.panel)}
    display: grid;
    gap: ${uiTokens.space.group};
  }
  ${card.label} {
    ${ui.text.eyebrow}
    margin: 0;
  }
  ${card.value} {
    ${ui.text.title}
    font-variant-numeric: tabular-nums;
  }
  ${card.delta} {
    ${ui.text.caption}
  }
`;
```

The theme imports only the component's type. `parts<typeof StatCard>("app-stat-card")` checks the
name and available members without loading that component's implementation. Within a `cx` composite,
values from one catalog expand in that catalog's stylesheet order. Separate CSS interpolations keep
ordinary CSS order. A plain external class string has no declarations, so a composite containing one
cannot be expanded inside a rule.

Class lists preserve order and omit `false`, `null`, `undefined` and empty strings. Lists can be
nested and can contain Signals. Use `cx` when a reusable composite should also retain declarations.
Inside a theme rule, keep hover, focus, disabled, responsive rules and one-off geometry in CSS.

## Options with variants

Components and themes share an options object from a module that imports neither implementation nor
assembled theme:

```ts
// plan-badge.options.ts
import { defineOptions } from "meowcss";
export const planBadgeOptions = defineOptions("app-plan-badge", {
  tone: ["free", "pro", "trial"],
});
```

```tsx
// plan-badge.tsx
import { h, type Context, type Props } from "meowjsx";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { planBadgeOptions } from "./plan-badge.options";

interface PlanBadgeProps extends Props, ThemedProps<typeof planBadgeOptions> {}

export function PlanBadge({ ref, ...props }: PlanBadgeProps, context: Context<typeof PlanBadge>) {
  return <span {...props} ref={[context.parts.root, ref]} />;
}
PlanBadge.meta = {
  name: "app-plan-badge",
  parts: ["root"],
  style: defineStyleProps(planBadgeOptions, { defaults: { tone: "free" } }),
} as const;
```

```ts
// plan-badge.styles.ts
import type { PlanBadge } from "./plan-badge";
import { css, parts } from "meowcss/meowjsx";
import { ui, uiTokens } from "meowtail/theme";
import { planBadgeOptions } from "./plan-badge.options";

const badge = parts<typeof PlanBadge>("app-plan-badge");
export const planBadgeStyles = css`
  ${badge.root} {
    ${ui.text.caption}
    display: inline-flex;
    padding: 2px ${uiTokens.space.group};
    border-radius: ${uiTokens.radius.sm};
    ${planBadgeOptions.when({ tone: "pro" })} {
      background: ${uiTokens.action.primary};
      color: ${uiTokens.action.onPrimary};
    }
  }
`;
```

`<PlanBadge tone="pro">` carries `data-option-app-plan-badge-tone="pro"`; the adapter consumes the
`tone` prop. `defineStyleProps` validates defaults, and the adapter checks that carrier parts
exist. Token assembly rejects conflicting definitions for the same option attribute. It does not
compare the component with an independently authored theme schema; share the options object.

## The floor

The foundation is Meowland's preflight. Inside a theme root it removes browser margins and
padding, makes borders solid and 0 wide in the theme's edge color (so `border` alone draws a
1px edge), sets headings and links in the surrounding type, removes list markers, makes media
block-level and contained, strips browser paint from controls and colors placeholders. It also
sets border-box sizing, a mono code face and one keyboard focus ring that a pointer press hides,
Tailwind rings included. Every rule has zero specificity. Use `Text` for copy and `Prose` for
reading content; Prose restores heading sizes, list markers and block spacing.

Theme values keep materials, typography and state behavior on the existing token roles. A part's
geometry stays beside that selector, where its exceptions can be reviewed. Dark colors resolve at
the nearest scheme region without rebuilding component instances.

Audit application fragments with the same rules as the standard theme:

```ts
import { auditCSS } from "meowcss";
import { standardAuditRules } from "meowtail/theme";

test("app styles stay on the standard scales", () => {
  for (const fragment of appStyles) expect(auditCSS(fragment, standardAuditRules)).toEqual([]);
});
```

The audit reports literal colors, durations, type sizes, line heights, weights and radii with their
selector and line. Token references, derived lengths, masks, `0` and `50%` pass. Accept a deliberate
exception through `allow` and keep its reason beside it. Spacing is not audited: part geometry can
use off-ramp lengths.

Icons follow [Which icon where](src/icons/README.md#which-icon-where). Each intent has one icon;
leading icons name the type, trailing icons name an action, and state uses the shared status marker.
Check a new composition in the real component scene, including focus, disabled state, a narrow
viewport and both themes. Type and audit checks do not establish those observations.

## Select a date with Calendar

`Calendar` shows one Gregorian month. Pass a civil date as `YYYY-MM-DD` and a month as
`YYYY-MM`, using years from 0001 through 9999. Today defaults to the host's local date at mount.
For a fixed preview, server-rendered page, or a calendar that stays open past midnight, supply
`today` explicitly. A Signal can keep it current.

Use `defaultValue` for a local selection. Pass `value` and write the proposed value back to its
Signal when the application owns selection. Use `null` for no selection. `month`, `defaultMonth`,
and `onMonthChange` give the visible month the same ownership rules. Either change callback can
call `details.cancel()` before the component writes local state. A controlled month needs a
synchronous host write to carry grid focus to the destination of a cross-month key press.

Keyboard navigation moves the grid's single tab stop. Enter and Space select the focused date.
Unavailable dates can receive focus and report their disabled state. The header controls keep
focus when they change the visible month. Today also sets the next grid tab stop to today's date.

Return a short noninteractive summary from `renderDaySummary`. The grid cell announces it as a
description alongside the full date. Place event links and other detail controls in the calendar's
children, which follow the grid in reading and tab order.

```tsx
const selected = signal<string | null>(null);

<Calendar
  value={selected}
  onValueChange={(date) => {
    selected.value = date;
  }}
  defaultMonth="2024-02"
  today="2024-02-29"
  weekStartsOn={1}
  renderDaySummary={(date) => (date === "2024-02-29" ? "1 event" : null)}
>
  <section aria-label="Events for the selected date">
    {derived(() => (selected.value === "2024-02-29" ? "Planning review" : "No events"))}
  </section>
</Calendar>;
```
