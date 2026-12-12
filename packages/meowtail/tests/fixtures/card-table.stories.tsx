import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { Card, CardContent, CodeBlock, Stack, Table } from "meowtail";
import { SystemStatus } from "../../blocks/system-status";

function files(name: string) {
  return (
    <Table
      aria-label={name}
      columns={[{ id: "path", header: "Path" }]}
      rows={[{ id: "config", cells: ["config.json"] }]}
    />
  );
}

export const CardTableBoundaries = defineStory({
  id: "card-table-boundaries",
  title: "Card table boundaries",
  render: () => (
    <Stack>
      <Card>
        <CardContent>{files("Default")}</CardContent>
        <CardContent paint="flush-inline">
          <Stack>{files("Wrapped")}</Stack>
          <Card>
            <CardContent paint="flush-inline">{files("Automatic embedding")}</CardContent>
          </Card>
          <Card variant="embedded">
            <CardContent paint="flush-inline">{files("Explicit embedding")}</CardContent>
          </Card>
          <Card variant="surface">
            <CardContent paint="flush-inline">{files("Nested surface")}</CardContent>
          </Card>
          <Table
            aria-label="Inspections"
            selectable
            defaultSelected={["files"]}
            columns={[{ id: "detail", header: "Detail" }]}
            rows={[
              { id: "code", cells: [<CodeBlock code="bun run build" />] },
              { id: "files", cells: [files("Inside a cell")] },
            ]}
          />
        </CardContent>
      </Card>
      <SystemStatus figures={[]} recent={[]} attention={[]} components={[]} />
      <SystemStatus
        figures={[]}
        recent={[]}
        attention={[]}
        components={[]}
        componentsUnavailable="Service offline"
      />
    </Stack>
  ),
});
