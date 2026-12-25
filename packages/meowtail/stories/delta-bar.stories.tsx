import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import { ActionRow, Button, DeltaBar, Stack, Table } from "meowtail";
import { Specimen, Specimens } from "./specimen";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format;
const longMoney = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  useGrouping: false,
}).format;

export const DeltaBarStory = defineStory({
  id: "delta-bar",
  title: "Delta Bar · Compare signed changes",
  component: "DeltaBar",
  group: "Content and inspection",
  groupOrder: 70,
  description:
    "Signed changes share a centered scale and keep their value labels when the marks reach the limit.",
  covers: [
    "Shared scale",
    "All-zero group",
    "Missing, invalid and overflow",
    "Live inputs",
    "Narrow Table",
  ],
  render: () => {
    const value = signal(25);
    const maxAbs = signal(100);
    return (
      <Specimens>
        <Specimen label="Shared scale" width="narrow">
          <Stack gap="group">
            <DeltaBar value={-50} maxAbs={maxAbs} formatValue={money} />
            <DeltaBar value={value} maxAbs={maxAbs} formatValue={money} />
          </Stack>
          <ActionRow>
            <Button
              onClick={() => {
                value.value = value.value === 25 ? -40 : 25;
                maxAbs.value = maxAbs.value === 100 ? 50 : 100;
              }}
            >
              Change value and scale
            </Button>
          </ActionRow>
        </Specimen>
        <Specimen label="All-zero group" width="narrow">
          <DeltaBar value={0} maxAbs={0} />
        </Specimen>
        <Specimen label="Missing, invalid and overflow" width="narrow">
          <Stack gap="group">
            <DeltaBar value={null} maxAbs={100} />
            <DeltaBar value={NaN} maxAbs={100} />
            <DeltaBar value={125} maxAbs={100} formatValue={money} />
          </Stack>
        </Specimen>
        <Specimen label="Long value in a narrow Table">
          <div style={{ maxWidth: "220px" }}>
            <Table
              aria-label="Revenue changes"
              narrow="stack"
              columns={[
                { id: "region", header: "Region" },
                { id: "change", header: "Change" },
              ]}
              rows={[
                {
                  id: "west",
                  cells: ["West", <DeltaBar value={1e35} maxAbs={2e35} formatValue={longMoney} />],
                },
              ]}
            />
          </div>
        </Specimen>
      </Specimens>
    );
  },
});
