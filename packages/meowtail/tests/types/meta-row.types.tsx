import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import {
  MetaRow,
  MetaRowItem,
  MetaRowIcon,
  MetaRowLabel,
  MetaRowProgress,
} from "../../src/components";
const value = signal<number | undefined>(42);
const row = (
  <MetaRow align="center">
    <MetaRowItem>
      <MetaRowIcon>i</MetaRowIcon>
      <MetaRowLabel>Facts</MetaRowLabel>
    </MetaRowItem>
    <MetaRowProgress value={value} tone="accent" aria-label="Budget" />
  </MetaRow>
);
void row;
// @ts-expect-error Facts are composed as children.
const oldItems = <MetaRow items={[]} />;
// @ts-expect-error Tone belongs to the progress part.
const oldTone = <MetaRow progressTone="accent" />;
// @ts-expect-error Progress is a numeric host fact.
const invalidProgress = <MetaRowProgress value="half" />;
void [oldItems, oldTone, invalidProgress];
