import { h } from "meowjsx";
import {
  Chart,
  NavItem,
  NavItemBadge,
  NavListItem,
  NavListItemBadge,
  ResourceCard,
} from "../../src/components";

// Props a published release accepted. Part props take native and unknown props, so without a
// `never` marker a stale call site would compile and write the name onto the DOM.
const navBadge = (
  <NavListItem>
    {/* @ts-expect-error The badge tone was removed; render an accent Badge inside it. */}
    <NavListItemBadge tone="accent">3</NavListItemBadge>
  </NavListItem>
);
const itemBadge = (
  <NavItem>
    {/* @ts-expect-error The badge tone was removed; render an accent Badge inside it. */}
    <NavItemBadge tone="accent">3</NavItemBadge>
  </NavItem>
);
// @ts-expect-error The card tone is now the variant option.
const card = <ResourceCard tone="muted" />;
const chart = (
  <Chart
    type="bar"
    title="Usage"
    categories={["a"]}
    series={[{ id: "x", label: "x", values: [1] }]}
    // @ts-expect-error The chart copy moved to labels.missing.
    missingLabel="n/a"
  />
);
const chartLabels = (
  <Chart
    type="bar"
    title="Usage"
    categories={["a"]}
    series={[{ id: "x", label: "x", values: [1] }]}
    labels={{ missing: "n/a", data: "Data", category: "Group", hint: "Use arrows" }}
  />
);
void [navBadge, itemBadge, card, chart, chartLabels];
