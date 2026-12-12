import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { mountStyles } from "meowcss/web";
import { defineStory } from "meowbook";
import { Button, Grid, Stack } from "meowtail";
import { TableOfContents, type TableOfContentsItem } from "../src/components/table-of-contents";
import { tableOfContentsStyles } from "../src/theme/components/table-of-contents.styles";

const overview = { id: "toc-overview", label: "Overview", level: 2 } as const;
const milestones = {
  id: "toc-milestones",
  label: "Milestones and decisions to review before the next planning session",
  level: 4,
} as const;
const references = { id: "toc-references%20", label: "References", level: 2 } as const;

export const TableOfContentsStory = defineStory({
  id: "table-of-contents",
  title: "Table Of Contents · Responsive document outline",
  // Keep this in the playground until the component is exported and registered.
  group: "Composition examples",
  groupOrder: 110,
  variant: "Responsive document outline",
  covers: ["TableOfContents", "navigation", "long-label"],
  render: () => {
    const items = signal<readonly TableOfContentsItem[]>([overview, milestones, references]);
    const activeId = signal<string | null>(overview.id);
    return (
      <div
        id="toc-example"
        ref={(element: HTMLDivElement) =>
          // The shared preview can include this fragment once the component is registered.
          mountStyles(
            element.ownerDocument,
            `@scope (#toc-example) { ${tableOfContentsStyles.text} }`,
          )
        }
      >
        <Grid align="start" gap="panel">
          <Stack gap="section">
            <h2 id="toc-name">On this page</h2>
            <TableOfContents aria-labelledby="toc-name" items={items} activeId={activeId} />
          </Stack>
          <Stack render={(props) => <article {...props} />} gap="section">
            <h2 id={overview.id}>{overview.label}</h2>
            <p>The working group meets on Friday to agree on the next round of milestones.</p>
            <h4 id={milestones.id}>{milestones.label}</h4>
            <p>Bring the current schedule and mark any dates that still need an owner.</p>
            <h2 id={references.id}>{references.label}</h2>
            <p>Use the meeting notes and delivery schedule to prepare for the discussion.</p>
            <Button
              onClick={() =>
                (activeId.value = activeId.value === references.id ? null : references.id)
              }
            >
              Toggle References as current
            </Button>
            <Button
              onClick={() => {
                items.value = [
                  overview,
                  { ...milestones, label: "Milestones and decisions" },
                  references,
                ];
              }}
            >
              Shorten the milestones link
            </Button>
          </Stack>
        </Grid>
      </div>
    );
  },
});
