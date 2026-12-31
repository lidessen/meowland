import { h } from "meowjsx";
import { Chart } from "../../src/content";
import { ResourceCard } from "../../src/components";

// Props a published release accepted. Part props take native and unknown props, so without a
// `never` marker a stale call site would compile and write the name onto the DOM.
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
void [card, chart, chartLabels];
