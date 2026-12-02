import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { Chart } from "../../../src/components/chart";
import { CodeBlock } from "../../../src/components/code-block";
import { CredentialSource } from "../../../src/components/credential-source";
import { JsonTree } from "../../../src/components/json-tree";
import { OutputBlock } from "../../../src/components/output-block";
import { Table } from "../../../src/components/table";
import { ToastRegion } from "../../../src/components/toast";
import { mountComponent } from "./mount";

const html = (node: unknown) => createWebRenderer(createRuntime()).renderToHtml(node as never);

test("built-in names and copy default to English and come from labels when given", () => {
  const code = html(<CodeBlock code="a" />);
  expect(code).toContain('aria-label="Soft wrap"');
  expect(code).toContain('aria-label="Code content"');
  expect(code).toContain('aria-label="Copy code"');
  const translated = html(
    <CodeBlock
      code="a"
      labels={{ softWrap: "Wrap lines", content: "Source text", copy: "Duplicate code" }}
    />,
  );
  expect(translated).toContain('aria-label="Wrap lines"');
  expect(translated).toContain('aria-label="Source text"');
  expect(translated).toContain('aria-label="Duplicate code"');

  expect(html(<OutputBlock rows={["x"]} copyText="x" />)).toContain('aria-label="Output content"');
  expect(
    html(<OutputBlock rows={["x"]} copyText="x" labels={{ content: "Printed output" }} />),
  ).toContain('aria-label="Printed output"');

  const chart = (labels?: { legend?: string }) =>
    html(
      <Chart
        type="bar"
        title="Load"
        categories={["a"]}
        series={[
          { id: "s1", label: "One", values: [1] },
          { id: "s2", label: "Two", values: [2] },
        ]}
        labels={labels}
      />,
    );
  expect(chart()).toContain('aria-label="Legend"');
  expect(chart({ legend: "Key" })).toContain('aria-label="Key"');

  const table = (labels?: { selectAll?: string }) =>
    html(
      <Table
        aria-label="Rows"
        selectable
        columns={[{ id: "a", header: "A" }]}
        rows={[{ id: "1", cells: ["x"] }]}
        labels={labels}
      />,
    );
  expect(table()).toContain('aria-label="Select all rows"');
  expect(table({ selectAll: "Pick every row" })).toContain('aria-label="Pick every row"');

  const credential = html(
    <CredentialSource
      source="environment"
      environmentName=""
      apiKey=""
      keepStored={false}
      hasStored={false}
      variables={[{ name: "KEY", available: true }]}
      labels={{ environmentPlaceholder: "Sample name", variables: "Checked variables" }}
      onSourceChange={() => {}}
      onEnvironmentChange={() => {}}
      onKeyChange={() => {}}
      onReplace={() => {}}
      onCheck={() => {}}
    />,
  );
  expect(credential).toContain('placeholder="Sample name"');
  expect(credential).toContain('aria-label="Checked variables"');

  expect(html(<ToastRegion />)).toContain('aria-label="Notifications"');
  expect(html(<ToastRegion labels={{ region: "Alerts" }} />)).toContain('aria-label="Alerts"');
  expect(
    html(<JsonTree data={{ a: 1 }} labels={{ copy: (name) => `Duplicate ${name}` }} />),
  ).toContain('aria-label="Duplicate JSON"');
});

test("labels are live", async () => {
  const labels = signal<{ softWrap?: string }>({});
  const view = mountComponent(<CodeBlock code="a" labels={labels} />);
  const wrap = () => view.host.querySelector("[aria-pressed]")!.getAttribute("aria-label");
  expect(wrap()).toBe("Soft wrap");
  labels.value = { softWrap: "Wrapping" };
  await Promise.resolve();
  expect(wrap()).toBe("Wrapping");
  view.unmount();
});
