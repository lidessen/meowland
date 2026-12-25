import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { themeAttributes } from "meowcss";
import { DeltaBar } from "../../../src/components/delta-bar";
import { Table } from "../../../src/components/table";
import { createMeowtail } from "../../../src/registry/factory";
import { defineMeowtailTheme, standardOptions } from "../../../src/theme";

const theme = defineMeowtailTheme();
const host = document.getElementById("host")!;
for (const [name, value] of Object.entries(
  themeAttributes(theme, standardOptions.select({ scheme: "light" })),
)) {
  host.setAttribute(name, value);
}
const style = document.createElement("style");
style.textContent = theme.cssText;
document.head.append(style);

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  useGrouping: false,
}).format;

createWebRenderer(createRuntime({ plugins: [createMeowtail()] })).render(
  <div>
    <div style={{ width: "320px" }}>
      <DeltaBar id="positive" value={25} maxAbs={100} />
      <DeltaBar id="negative" value={-50} maxAbs={100} />
      <DeltaBar id="tiny" value={0.01} maxAbs={100} />
      <DeltaBar id="zero" value={0} maxAbs={0} />
      <DeltaBar id="missing" value={null} maxAbs={100} />
      <DeltaBar id="invalid" value={Infinity} maxAbs={100} />
      <DeltaBar id="overflow" value={125} maxAbs={100} />
      <div dir="rtl">
        <DeltaBar id="rtl-positive" value={25} maxAbs={100} />
        <DeltaBar id="rtl-negative" value={-50} maxAbs={100} />
      </div>
    </div>
    <div id="table-host" style={{ width: "400px" }}>
      <Table
        aria-label="Changes"
        narrow="stack"
        columns={[
          { id: "region", header: "Region", width: 260 },
          { id: "change", header: "Change", width: 100 },
        ]}
        rows={[
          ...[1, -1250, 123456789, null, 0].map((value, index) => ({
            id: String(index),
            cells: ["West", <DeltaBar id={`stacked-${index}`} value={value} maxAbs={2e8} />],
          })),
          {
            id: "west",
            cells: [
              "West",
              <DeltaBar
                aria-label="Revenue change"
                value={1e45}
                maxAbs={2e45}
                formatValue={money}
              />,
            ],
          },
        ]}
      />
    </div>
  </div>,
  host,
);
