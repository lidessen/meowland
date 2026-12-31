import { h, keyed } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import {
  Button,
  Collapsible,
  CollapsibleSummary,
  Inline,
  Item,
  ItemContent,
  ItemGroup,
  ItemLine,
  Page,
  PageEyebrow,
  PageFrame,
  PageHeader,
  PageHeaderCopy,
  PageHeaderTitle,
  PageHeading,
  Stack,
  Text,
} from "meowtail";
import { Icon } from "meowtail/icons";

const notes = [
  {
    id: "intro",
    text: "Atlas 2.4 brings faster search and more predictable exports to every workspace.",
  },
  {
    id: "search",
    text: "Find a project by its short name. Search now includes archived work when you select All projects.",
  },
  { id: "filters", text: "Pin a filter to keep the same view the next time you open a project." },
  {
    id: "export",
    text: "CSV exports follow the column order of your saved view. Hidden columns stay out of the file.",
  },
  {
    id: "access",
    text: "Shared views now show who can edit them. Only workspace owners can change access.",
  },
  {
    id: "end",
    text: "The update rolls out on Thursday. Your saved views and existing links will keep working.",
  },
];

export function Docs02() {
  const rows = signal(notes);
  const selection = signal(new Set(["search", "filters", "export"]));
  let anchor: string | undefined;
  let dragging: string | undefined;
  function toggle(id: string, extend: boolean) {
    const index = rows.value.findIndex((row) => row.id === id);
    const start = rows.value.findIndex((row) => row.id === anchor);
    if (extend && start >= 0) {
      selection.value = new Set(
        rows.value.slice(Math.min(start, index), Math.max(start, index) + 1).map((row) => row.id),
      );
      return;
    }
    const next = new Set(selection.value);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    selection.value = next;
    anchor = id;
  }
  function move(direction: -1 | 1) {
    const next = [...rows.value];
    for (let offset = 1; offset < next.length; offset++) {
      const i = direction < 0 ? offset : next.length - 1 - offset;
      const other = i + direction;
      if (selection.value.has(next[i]!.id) && !selection.value.has(next[other]!.id)) {
        [next[i], next[other]] = [next[other]!, next[i]!];
      }
    }
    rows.value = next;
  }
  return (
    <PageFrame scrollOwner="layout">
      <Page width="content">
        <PageHeading>
          <PageEyebrow>Atlas / Releases / Draft</PageEyebrow>
          <PageHeader>
            <PageHeaderCopy>
              <PageHeaderTitle>What’s new in Atlas 2.4</PageHeaderTitle>
            </PageHeaderCopy>
          </PageHeader>
        </PageHeading>
        <Stack gap="group">
          <Inline align="center" justify="between" gap="group">
            <Text variant="label" role="status">
              {derived(() => `${selection.value.size} selected`)}
            </Text>
            <Inline align="center" gap="group">
              {([-1, 1] as const).map((direction) => (
                <Button
                  variant="quiet"
                  size="icon-small"
                  aria-label={direction < 0 ? "Move selection up" : "Move selection down"}
                  disabled={derived(
                    () =>
                      !rows.value.some((row, index) => {
                        const target = rows.value[index + direction];
                        return (
                          target && selection.value.has(row.id) && !selection.value.has(target.id)
                        );
                      }),
                  )}
                  onClick={() => move(direction)}
                >
                  <Icon name={direction < 0 ? "arrow-up" : "arrow-down"} />
                </Button>
              ))}
              <Button
                size="small"
                variant="outline"
                onClick={() => {
                  selection.value = new Set(
                    selection.value.size ? [] : rows.value.map((row) => row.id),
                  );
                  anchor = undefined;
                }}
              >
                {derived(() => (selection.value.size ? "Clear" : "Select all"))}
              </Button>
            </Inline>
          </Inline>
          <ItemGroup variant="range" role="group" aria-label="Release paragraphs">
            {keyed(
              rows,
              (row) => row.id,
              (row) => {
                const id = row.value.id;
                return (
                  <Item
                    role="button"
                    selected={derived(() => selection.value.has(id))}
                    render={(props, state) => (
                      <button
                        {...props}
                        type="button"
                        aria-pressed={derived(() => String(state.selected.value))}
                        onClick={(event: MouseEvent) => toggle(id, event.shiftKey)}
                        draggable="true"
                        onDragStart={(event: DragEvent) => {
                          dragging = id;
                          event.dataTransfer?.setData("text/plain", row.value.text);
                        }}
                        onDragEnd={() => {
                          dragging = undefined;
                        }}
                        onDragOver={(event: DragEvent) => {
                          if (dragging) event.preventDefault();
                        }}
                        onDrop={(event: DragEvent) => {
                          if (!dragging || dragging === id) return;
                          event.preventDefault();
                          const next = [...rows.value];
                          const source = next.findIndex((item) => item.id === dragging);
                          const target = next.findIndex((item) => item.id === id);
                          const [paragraph] = next.splice(source, 1);
                          next.splice(target, 0, paragraph!);
                          rows.value = next;
                          dragging = undefined;
                        }}
                      />
                    )}
                  >
                    <ItemLine render={(props) => <span {...props} />}>
                      <ItemContent>{row.value.text}</ItemContent>
                    </ItemLine>
                  </Item>
                );
              },
            )}
          </ItemGroup>
          <Text variant="caption">
            Select paragraphs to move them together. Shift-click to select a range, or drag a
            paragraph to reorder it.
          </Text>
        </Stack>
        <Collapsible>
          <CollapsibleSummary>Before publishing</CollapsibleSummary>
          <Text>
            Confirm the rollout date with Support and review the permissions wording with workspace
            owners.
          </Text>
        </Collapsible>
      </Page>
    </PageFrame>
  );
}
