import { h } from "meowjsx";
import { mapSignal, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import { Button, MetaRow, MetaRowItem, MetaRowLabel, MetaRowProgress } from "meowtail";
export const MetaRowContract = defineStory({
  id: "meta-row-v2-contract",
  title: "Meta row composition contract",
  render: () => {
    const first = signal(true);
    const progress = signal<number | undefined>(45);
    return (
      <div>
        <Button
          onClick={() => {
            first.value = !first.value;
          }}
        >
          Toggle first
        </Button>
        <Button
          onClick={() => {
            progress.value = NaN;
          }}
        >
          Invalidate
        </Button>
        <Button
          onClick={() => {
            progress.value = 120;
          }}
        >
          Restore progress
        </Button>
        <div style={{ width: "130px" }}>
          <MetaRow aria-label="Run facts" align="center">
            {mapSignal(first, (show) =>
              show ? (
                <MetaRowItem>
                  <MetaRowLabel>First fact</MetaRowLabel>
                </MetaRowItem>
              ) : null,
            )}
            <MetaRowItem>
              <MetaRowLabel>A long second fact</MetaRowLabel>
            </MetaRowItem>
            <MetaRowProgress value={progress} tone="accent" aria-label="Budget" />
          </MetaRow>
        </div>
        <MetaRow aria-label="Progress only">
          <MetaRowProgress value={60} />
        </MetaRow>
      </div>
    );
  },
});
