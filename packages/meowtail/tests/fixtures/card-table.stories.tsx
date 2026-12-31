import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { Card, CardContent, Stack, Table } from "meowtail";
import { CodeBlock } from "meowtail/content";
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
        <CardContent edge="bleed-inline">
          <Stack>{files("Wrapped")}</Stack>
          <Card>
            <CardContent edge="bleed-inline">{files("Automatic embedding")}</CardContent>
          </Card>
          <Card variant="embedded">
            <CardContent edge="bleed-inline">{files("Explicit embedding")}</CardContent>
          </Card>
          <Card variant="surface">
            <CardContent edge="bleed-inline">{files("Nested surface")}</CardContent>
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
